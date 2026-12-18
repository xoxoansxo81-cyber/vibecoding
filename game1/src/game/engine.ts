// 종스크롤 슈팅 게임 엔진 (캔버스 2D, 고정 60fps 스텝)
// 공중 적은 레이저로, 지상 목표는 조준점에 떨어지는 폭탄으로 공격한다.

export const W = 480;
export const H = 640;
const TS = 20; // 지형 타일 크기
const SCROLL = 1.2; // 지면 스크롤 속도 (px/frame)
const SIGHT_DIST = 150; // 기체와 폭격 조준점 사이 거리

export type Phase = "title" | "playing" | "paused" | "gameover";

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  bomb: boolean;
  pointer: { x: number; y: number } | null;
}

export interface HudState {
  phase: Phase;
  score: number;
  hiScore: number;
  lives: number;
  stage: number;
  power: number;
  distance: number;
  bossHp: number | null; // 0..100
}

type EnemyKind =
  | "dart"
  | "spinner"
  | "hunter"
  | "turret"
  | "dome"
  | "tank"
  | "barge"
  | "boss";

interface Enemy {
  kind: EnemyKind;
  ground: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseX: number;
  r: number;
  hp: number;
  maxHp: number;
  score: number;
  t: number;
  fireCd: number;
  flash: number;
  seed: number;
  alive: boolean;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alive: boolean;
}

interface Bomb {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number;
  dur: number;
}

interface Blast {
  x: number;
  y: number;
  t: number;
  dur: number;
  r: number;
  ground: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
}

interface Item {
  x: number;
  y: number;
  t: number;
  alive: boolean;
}

// ---------- 결정적 지형 노이즈 ----------
function hash(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function noise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

type Tile = "deep" | "water" | "sand" | "grass" | "forest" | "road";

function terrainAt(col: number, row: number): Tile {
  const roadCenter = 12 + Math.sin(row * 0.035) * 6 + Math.sin(row * 0.011) * 3;
  const n = noise(col / 7, row / 7) * 0.65 + noise(col / 3 + 50, row / 3 + 50) * 0.35;
  if (n < 0.24) return "deep";
  if (n < 0.33) return "water";
  if (Math.abs(col - roadCenter) < 0.9) return "road";
  if (n < 0.38) return "sand";
  if (n < 0.62) return "grass";
  return "forest";
}

const TILE_COLORS: Record<Tile, [string, string]> = {
  deep: ["#16406b", "#1a4877"],
  water: ["#2265a3", "#2a70b0"],
  sand: ["#c9b27a", "#d2bc86"],
  grass: ["#4f8a3c", "#568f42"],
  forest: ["#2f6230", "#336834"],
  road: ["#8a8478", "#928c80"],
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const dist2 = (ax: number, ay: number, bx: number, by: number) =>
  (ax - bx) * (ax - bx) + (ay - by) * (ay - by);

export class Game {
  phase: Phase = "title";
  hiScore = 0;

  private scroll = 0;
  private frame = 0;
  private score = 0;
  private lives = 3;
  private stage = 1;
  private power = 1;
  private player = { x: W / 2, y: H - 90, inv: 0, alive: true, respawn: 0, bank: 0 };
  private shots: Bullet[] = [];
  private eBullets: Bullet[] = [];
  private enemies: Enemy[] = [];
  private bombs: Bomb[] = [];
  private blasts: Blast[] = [];
  private parts: Particle[] = [];
  private items: Item[] = [];
  private shotCd = 0;
  private bombHeld = false;
  private stageTime = 0;
  private boss: Enemy | null = null;
  private bossSpawned = false;
  private airCd = 90;
  private groundCd = 60;
  private banner = { text: "", t: 0 };
  private shake = 0;

  start() {
    this.phase = "playing";
    this.scroll = 0;
    this.frame = 0;
    this.score = 0;
    this.lives = 3;
    this.stage = 1;
    this.power = 1;
    this.player = { x: W / 2, y: H - 90, inv: 120, alive: true, respawn: 0, bank: 0 };
    this.shots = [];
    this.eBullets = [];
    this.enemies = [];
    this.bombs = [];
    this.blasts = [];
    this.parts = [];
    this.items = [];
    this.shotCd = 0;
    this.stageTime = 0;
    this.boss = null;
    this.bossSpawned = false;
    this.airCd = 90;
    this.groundCd = 60;
    this.banner = { text: "STAGE 1", t: 120 };
  }

  togglePause() {
    if (this.phase === "playing") this.phase = "paused";
    else if (this.phase === "paused") this.phase = "playing";
  }

  getHud(): HudState {
    return {
      phase: this.phase,
      score: this.score,
      hiScore: Math.max(this.hiScore, this.score),
      lives: this.lives,
      stage: this.stage,
      power: this.power,
      distance: Math.floor(this.scroll / 10),
      bossHp: this.boss ? Math.max(0, Math.round((this.boss.hp / this.boss.maxHp) * 100)) : null,
    };
  }

  // ---------- 업데이트 ----------
  update(input: InputState) {
    // 타이틀/게임오버 화면에서도 배경은 천천히 흐른다
    if (this.phase === "paused") return;
    this.frame++;
    this.scroll += this.phase === "playing" ? SCROLL : SCROLL * 0.6;
    if (this.phase !== "playing") {
      this.updateEffects();
      return;
    }

    this.stageTime++;
    if (this.banner.t > 0) this.banner.t--;
    if (this.shake > 0) this.shake *= 0.9;

    this.updatePlayer(input);
    this.spawn();
    this.updateEnemies();
    this.updateProjectiles();
    this.updateEffects();
    this.collide();
  }

  private updatePlayer(input: InputState) {
    const p = this.player;
    if (!p.alive) {
      p.respawn--;
      if (p.respawn <= 0) {
        if (this.lives <= 0) {
          this.phase = "gameover";
          this.hiScore = Math.max(this.hiScore, this.score);
          return;
        }
        p.alive = true;
        p.x = W / 2;
        p.y = H - 90;
        p.inv = 150;
      }
      return;
    }
    if (p.inv > 0) p.inv--;

    const speed = 4.2;
    let dx = 0;
    let dy = 0;
    if (input.pointer) {
      const tx = input.pointer.x;
      const ty = input.pointer.y - 70; // 손가락에 가려지지 않도록 위쪽으로
      const ddx = tx - p.x;
      const ddy = ty - p.y;
      const d = Math.hypot(ddx, ddy);
      const step = Math.min(d, speed * 1.6);
      if (d > 0.5) {
        dx = (ddx / d) * step;
        dy = (ddy / d) * step;
      }
    } else {
      if (input.left) dx -= 1;
      if (input.right) dx += 1;
      if (input.up) dy -= 1;
      if (input.down) dy += 1;
      if (dx && dy) {
        dx *= Math.SQRT1_2;
        dy *= Math.SQRT1_2;
      }
      dx *= speed;
      dy *= speed;
    }
    p.x = Math.min(W - 16, Math.max(16, p.x + dx));
    p.y = Math.min(H - 24, Math.max(SIGHT_DIST + 20, p.y + dy));
    p.bank += (Math.sign(dx) - p.bank) * 0.2;

    // 공중 레이저
    if (this.shotCd > 0) this.shotCd--;
    if ((input.fire || input.pointer) && this.shotCd <= 0) {
      this.shotCd = 7;
      const mk = (ox: number, vx: number) =>
        this.shots.push({ x: p.x + ox, y: p.y - 24, vx, vy: -11, r: 3, alive: true });
      mk(-5, 0);
      mk(5, 0);
      if (this.power >= 2) {
        mk(-10, -1.4);
        mk(10, 1.4);
      }
      if (this.power >= 3) {
        mk(-14, -2.8);
        mk(14, 2.8);
      }
    }

    // 지상 폭탄 (누를 때마다 1발, 동시에 최대 2발)
    if (input.bomb && !this.bombHeld && this.bombs.length < 2) {
      this.bombs.push({ sx: p.x, sy: p.y - 10, tx: p.x, ty: p.y - SIGHT_DIST, t: 0, dur: 26 });
    }
    this.bombHeld = input.bomb;
  }

  private spawn() {
    const bossTime = 60 * 45;
    if (!this.bossSpawned && this.stageTime > bossTime) {
      this.bossSpawned = true;
      this.banner = { text: "WARNING", t: 150 };
      const hp = 70 + this.stage * 30;
      this.boss = this.makeEnemy("boss", W / 2, -80, { hp, r: 42, score: 10000 * this.stage });
      this.enemies.push(this.boss);
    }

    const bossActive = this.boss !== null;
    const lvl = this.stage;

    if (--this.airCd <= 0) {
      this.airCd = Math.max(35, 105 - lvl * 10) + rand(0, 40) + (bossActive ? 120 : 0);
      const pick = Math.random();
      if (pick < 0.4) {
        const x = rand(50, W - 50);
        for (let i = 0; i < 5; i++) {
          const e = this.makeEnemy("dart", x, -20 - i * 36, { hp: 1, r: 11, score: 100 });
          e.seed = i * 0.6;
          this.enemies.push(e);
        }
      } else if (pick < 0.75) {
        const cx = rand(110, W - 110);
        for (let i = 0; i < 3; i++) {
          const e = this.makeEnemy("spinner", cx, -30 - i * 50, { hp: 2, r: 13, score: 200 });
          e.seed = i * 1.4;
          e.fireCd = 60 + i * 20;
          this.enemies.push(e);
        }
      } else {
        const n = lvl >= 2 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const e = this.makeEnemy("hunter", rand(40, W - 40), -30, { hp: 3, r: 14, score: 400 });
          e.t = -i * 25;
          this.enemies.push(e);
        }
      }
    }

    if (--this.groundCd <= 0) {
      this.groundCd = Math.max(30, 80 - lvl * 8) + rand(0, 50);
      const x = Math.floor(rand(1, W / TS - 1)) * TS + TS / 2;
      const y = -24;
      const tile = terrainAt(Math.floor(x / TS), Math.floor((this.scroll + H - y) / TS));
      if (tile === "deep" || tile === "water") {
        const e = this.makeEnemy("barge", x, y, { hp: 1, r: 15, score: 300 });
        e.vx = Math.random() < 0.5 ? -0.4 : 0.4;
        e.fireCd = rand(40, 120);
        this.enemies.push(e);
      } else {
        const r = Math.random();
        if (r < 0.45) {
          const e = this.makeEnemy("turret", x, y, { hp: 1, r: 13, score: 250 });
          e.fireCd = rand(60, 140);
          this.enemies.push(e);
        } else if (r < 0.72) {
          this.enemies.push(this.makeEnemy("dome", x, y, { hp: 1, r: 16, score: 500 }));
        } else {
          const e = this.makeEnemy("tank", x, y, { hp: 1, r: 12, score: 350 });
          e.vx = Math.random() < 0.5 ? -0.5 : 0.5;
          e.fireCd = rand(80, 160);
          this.enemies.push(e);
        }
      }
    }
  }

  private makeEnemy(
    kind: EnemyKind,
    x: number,
    y: number,
    o: { hp: number; r: number; score: number },
  ): Enemy {
    const ground = kind === "turret" || kind === "dome" || kind === "tank" || kind === "barge";
    return {
      kind,
      ground,
      x,
      y,
      vx: 0,
      vy: 0,
      baseX: x,
      r: o.r,
      hp: o.hp,
      maxHp: o.hp,
      score: o.score,
      t: 0,
      fireCd: 90,
      flash: 0,
      seed: 0,
      alive: true,
    };
  }

  private aimShot(x: number, y: number, speed: number, spread = 0) {
    const p = this.player;
    const a = Math.atan2(p.y - y, p.x - x) + spread;
    this.eBullets.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 4, alive: true });
  }

  private updateEnemies() {
    const p = this.player;
    const bspd = 2.6 + this.stage * 0.35;
    for (const e of this.enemies) {
      e.t++;
      if (e.flash > 0) e.flash--;
      switch (e.kind) {
        case "dart":
          e.y += 3 + this.stage * 0.2;
          e.x = e.baseX + Math.sin(e.t * 0.06 + e.seed) * 40;
          if (e.t === 45 && Math.random() < 0.35 && p.alive) this.aimShot(e.x, e.y, bspd);
          break;
        case "spinner":
          e.y += 1.5;
          e.x = e.baseX + Math.sin(e.t * 0.045 + e.seed) * 80;
          if (--e.fireCd <= 0 && e.y > 0 && p.alive) {
            e.fireCd = Math.max(60, 120 - this.stage * 10);
            this.aimShot(e.x, e.y, bspd);
          }
          break;
        case "hunter":
          if (e.t < 0) break;
          if (e.t < 45) e.y += 3;
          else if (e.t === 70) {
            const a = Math.atan2(p.y - e.y, p.x - e.x);
            e.vx = Math.cos(a) * 5.5;
            e.vy = Math.sin(a) * 5.5;
            if (p.alive) {
              this.aimShot(e.x, e.y, bspd, -0.25);
              this.aimShot(e.x, e.y, bspd, 0.25);
            }
          } else if (e.t > 70) {
            e.x += e.vx;
            e.y += e.vy;
          }
          break;
        case "turret":
        case "dome":
          e.y += SCROLL;
          break;
        case "tank":
        case "barge":
          e.y += SCROLL + (e.kind === "tank" ? 0.35 : 0);
          e.x += e.vx;
          if (e.x < 20 || e.x > W - 20) e.vx *= -1;
          break;
        case "boss":
          this.updateBoss(e, bspd);
          break;
      }
      if ((e.kind === "turret" || e.kind === "tank" || e.kind === "barge") && p.alive) {
        if (--e.fireCd <= 0 && e.y > 30 && e.y < p.y - 60) {
          e.fireCd = Math.max(70, 150 - this.stage * 12) + rand(0, 40);
          this.aimShot(e.x, e.y, bspd * 0.9);
        }
      }
      if (e.y > H + 50 || e.y < -260 || e.x < -80 || e.x > W + 80) e.alive = false;
    }
  }

  private updateBoss(e: Enemy, bspd: number) {
    if (e.y < 120) {
      e.y += 1.2;
      return;
    }
    e.x = W / 2 + Math.sin((e.t - 80) * 0.012) * 150;
    const angry = e.hp < e.maxHp * 0.5;
    if (e.t % (angry ? 55 : 80) === 0) {
      const n = 12 + this.stage * 2;
      const off = (e.t * 0.05) % (Math.PI * 2);
      for (let i = 0; i < n; i++) {
        const a = off + (i / n) * Math.PI * 2;
        this.eBullets.push({
          x: e.x,
          y: e.y + 10,
          vx: Math.cos(a) * bspd * 0.8,
          vy: Math.sin(a) * bspd * 0.8,
          r: 4,
          alive: true,
        });
      }
    }
    if (this.player.alive && e.t % (angry ? 20 : 34) === 0) {
      for (const s of [-0.2, 0, 0.2]) this.aimShot(e.x, e.y + 30, bspd * 1.15, s);
    }
  }

  private updateProjectiles() {
    for (const s of this.shots) {
      s.x += s.vx;
      s.y += s.vy;
      if (s.y < -20) s.alive = false;
    }
    for (const b of this.eBullets) {
      b.x += b.vx;
      b.y += b.vy;
      if (b.x < -10 || b.x > W + 10 || b.y < -10 || b.y > H + 10) b.alive = false;
    }
    for (const it of this.items) {
      it.t++;
      it.y += 1.3;
      it.x += Math.sin(it.t * 0.05) * 0.6;
      if (it.y > H + 20) it.alive = false;
    }
    // 폭탄: 목표 지점이 지면과 함께 흘러간다
    for (const b of this.bombs) {
      b.t++;
      b.ty += SCROLL;
      if (b.t >= b.dur) {
        this.blasts.push({ x: b.tx, y: b.ty, t: 0, dur: 24, r: 28, ground: true });
        for (const e of this.enemies) {
          if (e.ground && e.alive && dist2(e.x, e.y, b.tx, b.ty) < (e.r + 20) ** 2) {
            e.hp--;
            e.flash = 4;
            if (e.hp <= 0) this.kill(e);
          }
        }
      }
    }
    this.bombs = this.bombs.filter((b) => b.t < b.dur);
  }

  private updateEffects() {
    for (const bl of this.blasts) {
      bl.t++;
      if (bl.ground) bl.y += SCROLL;
    }
    this.blasts = this.blasts.filter((b) => b.t < b.dur);
    for (const pt of this.parts) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life--;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    this.shots = this.shots.filter((s) => s.alive);
    this.eBullets = this.eBullets.filter((b) => b.alive);
    this.enemies = this.enemies.filter((e) => e.alive);
    this.items = this.items.filter((i) => i.alive);
  }

  private burst(x: number, y: number, n: number, colors: string[], speed = 3) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * speed;
      const life = 20 + Math.random() * 25;
      this.parts.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life,
        max: life,
        color: colors[i % colors.length],
      });
    }
  }

  private kill(e: Enemy) {
    e.alive = false;
    this.score += e.score;
    if (e.kind === "boss") {
      this.boss = null;
      this.shake = 14;
      for (let i = 0; i < 8; i++) {
        this.blasts.push({ x: e.x + rand(-40, 40), y: e.y + rand(-30, 30), t: -i * 5, dur: 30, r: 40, ground: false });
      }
      this.burst(e.x, e.y, 80, ["#fff4c2", "#ffb347", "#ff5e3a"], 6);
      this.eBullets = [];
      this.score += 5000 * this.stage;
      this.stage++;
      this.stageTime = 0;
      this.bossSpawned = false;
      this.banner = { text: `STAGE ${this.stage}`, t: 150 };
      this.items.push({ x: e.x, y: e.y, t: 0, alive: true });
      return;
    }
    this.blasts.push({ x: e.x, y: e.y, t: 0, dur: 22, r: e.r + 10, ground: e.ground });
    this.burst(e.x, e.y, 14, e.ground ? ["#ffcf6b", "#8b5a2b", "#444"] : ["#fff4c2", "#ffb347", "#ff5e3a"]);
    if ((e.kind === "tank" || e.kind === "barge" || e.kind === "dome") && Math.random() < 0.22) {
      this.items.push({ x: e.x, y: e.y, t: 0, alive: true });
    }
  }

  private collide() {
    // 레이저는 공중 적만 맞힌다 (지상 목표 위로 지나감)
    for (const s of this.shots) {
      if (!s.alive) continue;
      for (const e of this.enemies) {
        if (!e.alive || e.ground || (e.kind === "boss" && e.y < 60)) continue;
        if (dist2(s.x, s.y, e.x, e.y) < (e.r + 4) ** 2) {
          s.alive = false;
          e.hp--;
          e.flash = 3;
          if (e.hp <= 0) this.kill(e);
          break;
        }
      }
    }

    const p = this.player;
    if (!p.alive) return;

    for (const it of this.items) {
      if (it.alive && dist2(it.x, it.y, p.x, p.y) < 22 ** 2) {
        it.alive = false;
        if (this.power < 3) this.power++;
        else this.score += 2000;
        this.burst(it.x, it.y, 10, ["#7df9ff", "#ffffff"], 2);
      }
    }

    if (p.inv > 0) return;
    let hit = false;
    for (const b of this.eBullets) {
      if (b.alive && dist2(b.x, b.y, p.x, p.y) < (b.r + 4) ** 2) {
        hit = true;
        break;
      }
    }
    if (!hit) {
      for (const e of this.enemies) {
        if (e.alive && !e.ground && dist2(e.x, e.y, p.x, p.y) < (e.r * 0.8 + 7) ** 2) {
          hit = true;
          if (e.kind !== "boss") this.kill(e);
          break;
        }
      }
    }
    if (hit) {
      p.alive = false;
      p.respawn = 100;
      this.lives--;
      this.power = Math.max(1, this.power - 1);
      this.shake = 10;
      this.eBullets = [];
      this.bombs = [];
      this.blasts.push({ x: p.x, y: p.y, t: 0, dur: 36, r: 40, ground: false });
      this.burst(p.x, p.y, 40, ["#ffffff", "#7df9ff", "#ffb347"], 5);
    }
  }

  // ---------- 렌더링 ----------
  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    if (this.shake > 0.5) {
      ctx.translate(rand(-this.shake, this.shake), rand(-this.shake, this.shake));
    }
    this.drawTerrain(ctx);

    for (const e of this.enemies) if (e.ground) this.drawEnemy(ctx, e);
    for (const bl of this.blasts) if (bl.ground) this.drawBlast(ctx, bl);
    for (const b of this.bombs) this.drawBomb(ctx, b);
    for (const it of this.items) this.drawItem(ctx, it);

    const p = this.player;
    const showPlayer = this.phase !== "title" && this.phase !== "gameover" && p.alive;
    if (showPlayer) {
      // 그림자 (고도감)
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(p.x + 22, p.y + 32, 20, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const e of this.enemies) if (!e.ground) this.drawEnemy(ctx, e);

    ctx.fillStyle = "#b6fbff";
    for (const s of this.shots) {
      ctx.fillRect(s.x - 1.5, s.y - 8, 3, 14);
    }
    for (const b of this.eBullets) {
      ctx.fillStyle = "#ff3d6e";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe3ea";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r - 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (showPlayer) {
      if (p.inv <= 0 || Math.floor(p.inv / 4) % 2 === 0) this.drawPlayer(ctx);
      this.drawSight(ctx);
    }

    for (const bl of this.blasts) if (!bl.ground) this.drawBlast(ctx, bl);
    for (const pt of this.parts) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (this.banner.t > 0 && this.phase === "playing") {
      const a = Math.min(1, this.banner.t / 30);
      ctx.globalAlpha = a;
      ctx.fillStyle = this.banner.text === "WARNING" ? "#ff4d4d" : "#fff7d6";
      ctx.font = "bold 40px var(--font-geist-mono), monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.banner.text, W / 2, H / 2 - 40);
      ctx.globalAlpha = 1;
    }
  }

  private drawTerrain(ctx: CanvasRenderingContext2D) {
    const base = this.scroll;
    const r0 = Math.floor(base / TS);
    const r1 = Math.floor((base + H) / TS) + 1;
    const cols = W / TS;
    for (let r = r0; r <= r1; r++) {
      const y = Math.round(H + base - (r + 1) * TS);
      for (let c = 0; c < cols; c++) {
        const tile = terrainAt(c, r);
        const h = hash(c * 7 + 3, r * 13 + 1);
        ctx.fillStyle = TILE_COLORS[tile][h < 0.5 ? 0 : 1];
        ctx.fillRect(c * TS, y, TS, TS);
        const x = c * TS;
        if (tile === "forest") {
          ctx.fillStyle = "#1f4a22";
          ctx.beginPath();
          ctx.arc(x + 6 + h * 8, y + 7, 5, 0, Math.PI * 2);
          ctx.arc(x + 13 - h * 4, y + 14, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile === "grass" && h > 0.82) {
          ctx.fillStyle = "#6aa452";
          ctx.fillRect(x + h * 12, y + 8, 3, 3);
        } else if (tile === "water" && h > 0.75) {
          ctx.fillStyle = "rgba(255,255,255,0.18)";
          ctx.fillRect(x + 3, y + (this.frame / 6 + h * 20) % TS, 9, 1.5);
        } else if (tile === "road") {
          ctx.fillStyle = "#d8d2b8";
          if (r % 2 === 0) ctx.fillRect(x + TS / 2 - 1, y + 4, 2, 10);
        }
      }
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    ctx.save();
    ctx.translate(p.x, p.y);
    // 좌우 이동 시 살짝 기울어 보이도록
    ctx.rotate(p.bank * 0.08);
    ctx.scale(1 - Math.abs(p.bank) * 0.12, 1);

    // 4발 점보 여객기 (위에서 본 모습)
    const ENGINES: [number, number][] = [
      [-17, 5],
      [-9, 0],
      [9, 0],
      [17, 5],
    ];

    // 엔진 배기 불꽃
    const fl = 4 + Math.sin(this.frame * 0.8) * 2;
    ctx.fillStyle = "rgba(255, 190, 90, 0.85)";
    for (const [ex, ey] of ENGINES) {
      ctx.beginPath();
      ctx.moveTo(ex - 1.5, ey + 5);
      ctx.lineTo(ex, ey + 5 + fl);
      ctx.lineTo(ex + 1.5, ey + 5);
      ctx.fill();
    }

    // 주날개 (후퇴익)
    ctx.fillStyle = "#c9d2db";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 2.5, -7);
      ctx.lineTo(s * 25, 9);
      ctx.lineTo(s * 25, 12);
      ctx.lineTo(s * 2.5, 5);
      ctx.closePath();
      ctx.fill();
    }
    // 수평 꼬리날개
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 2, 14);
      ctx.lineTo(s * 11, 21);
      ctx.lineTo(s * 11, 23);
      ctx.lineTo(s * 2, 20);
      ctx.closePath();
      ctx.fill();
    }

    // 엔진 나셀
    for (const [ex, ey] of ENGINES) {
      ctx.fillStyle = "#8b96a3";
      ctx.fillRect(ex - 2, ey - 4, 4, 9);
      ctx.fillStyle = "#3b4450";
      ctx.fillRect(ex - 1.5, ey - 4, 3, 1.5);
    }

    // 동체 (하늘색 도색)
    ctx.fillStyle = "#8ccfee";
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.quadraticCurveTo(3.6, -23, 3.6, -16);
    ctx.lineTo(3.4, 16);
    ctx.quadraticCurveTo(2.4, 23, 0, 25);
    ctx.quadraticCurveTo(-2.4, 23, -3.4, 16);
    ctx.lineTo(-3.6, -16);
    ctx.quadraticCurveTo(-3.6, -23, 0, -26);
    ctx.fill();

    // 2층 객실 혹 (점보기 특유의 앞쪽 혹)
    ctx.fillStyle = "#b5e2f7";
    ctx.beginPath();
    ctx.ellipse(0, -15, 2.4, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 동체 하단 은색 띠 & 수직 꼬리날개
    ctx.fillStyle = "#e7edf2";
    ctx.fillRect(-0.8, -4, 1.6, 18);
    ctx.fillStyle = "#3b7fb6";
    ctx.beginPath();
    ctx.moveTo(-1, 13);
    ctx.lineTo(1, 13);
    ctx.lineTo(0.8, 25);
    ctx.lineTo(-0.8, 25);
    ctx.closePath();
    ctx.fill();

    // 조종석 창
    ctx.fillStyle = "#1d2a38";
    ctx.fillRect(-2, -23, 4, 1.6);
    ctx.restore();
  }

  private drawSight(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    const sx = p.x;
    const sy = p.y - SIGHT_DIST;
    const locked = this.enemies.some(
      (e) => e.ground && dist2(e.x, e.y, sx, sy) < (e.r + 12) ** 2,
    );
    ctx.strokeStyle = locked ? "#ff3b3b" : "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    const s = locked ? 9 + Math.sin(this.frame * 0.5) * 2 : 10;
    ctx.beginPath();
    ctx.moveTo(sx - s, sy - s + 4);
    ctx.lineTo(sx - s, sy - s);
    ctx.lineTo(sx - s + 4, sy - s);
    ctx.moveTo(sx + s - 4, sy - s);
    ctx.lineTo(sx + s, sy - s);
    ctx.lineTo(sx + s, sy - s + 4);
    ctx.moveTo(sx + s, sy + s - 4);
    ctx.lineTo(sx + s, sy + s);
    ctx.lineTo(sx + s - 4, sy + s);
    ctx.moveTo(sx - s + 4, sy + s);
    ctx.lineTo(sx - s, sy + s);
    ctx.lineTo(sx - s, sy + s - 4);
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
  }

  private drawBomb(ctx: CanvasRenderingContext2D, b: Bomb) {
    const k = b.t / b.dur;
    const x = b.sx + (b.tx - b.sx) * k;
    const y = b.sy + (b.ty - b.sy) * k;
    const size = 5 - k * 2.5;
    ctx.fillStyle = "#2b2b2b";
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(x, y, size * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawItem(ctx: CanvasRenderingContext2D, it: Item) {
    const pulse = 1 + Math.sin(it.t * 0.2) * 0.12;
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#0b3b4a";
    ctx.strokeStyle = "#7df9ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(11, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", 0, 1);
    ctx.restore();
    ctx.textBaseline = "alphabetic";
  }

  private drawBlast(ctx: CanvasRenderingContext2D, bl: Blast) {
    if (bl.t < 0) return;
    const k = bl.t / bl.dur;
    const r = bl.r * (0.4 + k * 0.8);
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = bl.ground ? "#ff9b3d" : "#ffd36b";
    ctx.beginPath();
    ctx.arc(bl.x, bl.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff6d8";
    ctx.beginPath();
    ctx.arc(bl.x, bl.y, r * 0.55 * (1 - k), 0, Math.PI * 2);
    ctx.fill();
    if (bl.ground && k > 0.4) {
      ctx.globalAlpha = 0.5 * (1 - k);
      ctx.fillStyle = "#2a1d10";
      ctx.beginPath();
      ctx.arc(bl.x, bl.y, bl.r * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const white = e.flash > 0;
    const c = (col: string) => (white ? "#ffffff" : col);
    switch (e.kind) {
      case "dart": {
        ctx.rotate(Math.cos(e.t * 0.06 + e.seed) * 0.4);
        ctx.fillStyle = c("#f2c14e");
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.lineTo(10, -8);
        ctx.lineTo(0, -3);
        ctx.lineTo(-10, -8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c("#7a3e00");
        ctx.fillRect(-1.5, -3, 3, 10);
        break;
      }
      case "spinner": {
        ctx.rotate(e.t * 0.15);
        ctx.fillStyle = c("#c77dff");
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(13, -4);
          ctx.lineTo(13, 4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = c("#3c096c");
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "hunter": {
        if (e.t > 70) ctx.rotate(Math.atan2(e.vy, e.vx) - Math.PI / 2);
        ctx.fillStyle = c("#ef476f");
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.lineTo(13, -2);
        ctx.lineTo(7, -12);
        ctx.lineTo(-7, -12);
        ctx.lineTo(-13, -2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c("#ffd6e0");
        ctx.fillRect(-3, -4, 6, 6);
        break;
      }
      case "turret": {
        ctx.fillStyle = c("#5b5f66");
        ctx.fillRect(-12, -12, 24, 24);
        ctx.fillStyle = c("#3a3d42");
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        const a = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        ctx.strokeStyle = c("#22252a");
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.stroke();
        break;
      }
      case "dome": {
        ctx.fillStyle = c("#9aa5b1");
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c("#d64545");
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c(e.t % 40 < 20 ? "#ffeb99" : "#8a1c1c");
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "tank": {
        ctx.fillStyle = c("#2d2d2d");
        ctx.fillRect(-12, -11, 5, 22);
        ctx.fillRect(7, -11, 5, 22);
        ctx.fillStyle = c("#6b7f3a");
        ctx.fillRect(-8, -9, 16, 18);
        ctx.fillStyle = c("#4a5a26");
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-1.5, 0, 3, 13);
        break;
      }
      case "barge": {
        ctx.fillStyle = c("#7b5e3b");
        ctx.beginPath();
        ctx.moveTo(-8, -16);
        ctx.lineTo(8, -16);
        ctx.lineTo(10, 10);
        ctx.lineTo(0, 17);
        ctx.lineTo(-10, 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c("#d9d9d9");
        ctx.fillRect(-4, -6, 8, 8);
        break;
      }
      case "boss": {
        const glow = 0.5 + Math.sin(e.t * 0.1) * 0.5;
        ctx.fillStyle = c("#39424e");
        ctx.beginPath();
        ctx.moveTo(-70, -10);
        ctx.lineTo(-40, -36);
        ctx.lineTo(40, -36);
        ctx.lineTo(70, -10);
        ctx.lineTo(50, 22);
        ctx.lineTo(-50, 22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c("#5c6b7a");
        ctx.fillRect(-58, -6, 22, 30);
        ctx.fillRect(36, -6, 22, 30);
        ctx.fillStyle = c("#212830");
        ctx.fillRect(-52, 22, 10, 10);
        ctx.fillRect(42, 22, 10, 10);
        ctx.fillStyle = c(`rgba(255, ${Math.floor(80 + glow * 120)}, 60, 1)`);
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c("#fff1c1");
        ctx.beginPath();
        ctx.arc(0, 0, 7 + glow * 3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
    ctx.restore();
  }
}
