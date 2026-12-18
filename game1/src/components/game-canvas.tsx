"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bomb, Crosshair, Heart, Pause, Play, RotateCcw, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Game, H, W, type HudState, type InputState } from "@/game/engine";

const HI_KEY = "game1.hiScore";
const STEP = 1000 / 60;

const KEYMAP: Record<string, keyof Omit<InputState, "pointer">> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  KeyZ: "fire",
  KeyJ: "fire",
  Space: "fire",
  KeyX: "bomb",
  KeyK: "bomb",
};

export function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
    bomb: false,
    pointer: null,
  });
  const [hud, setHud] = useState<HudState | null>(null);

  const start = useCallback(() => {
    gameRef.current?.start();
    canvasRef.current?.focus();
  }, []);

  const togglePause = useCallback(() => {
    gameRef.current?.togglePause();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const game = new Game();
    game.hiScore = Number(localStorage.getItem(HI_KEY) ?? 0) || 0;
    gameRef.current = game;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let hudTick = 0;
    let savedHi = game.hiScore;

    const loop = (now: number) => {
      acc += Math.min(now - last, 250);
      last = now;
      while (acc >= STEP) {
        game.update(inputRef.current);
        acc -= STEP;
      }
      game.draw(ctx);

      if (++hudTick % 4 === 0) {
        const next = game.getHud();
        setHud((prev) =>
          prev &&
          prev.phase === next.phase &&
          prev.score === next.score &&
          prev.lives === next.lives &&
          prev.stage === next.stage &&
          prev.power === next.power &&
          prev.bossHp === next.bossHp &&
          prev.distance === next.distance
            ? prev
            : next,
        );
        if (next.hiScore > savedHi && next.phase === "gameover") {
          savedHi = next.hiScore;
          localStorage.setItem(HI_KEY, String(savedHi));
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onKey = (down: boolean) => (ev: KeyboardEvent) => {
      if (down && (ev.code === "KeyP" || ev.code === "Escape")) {
        game.togglePause();
        return;
      }
      if (down && ev.code === "Enter" && (game.phase === "title" || game.phase === "gameover")) {
        game.start();
        return;
      }
      const k = KEYMAP[ev.code];
      if (!k) return;
      ev.preventDefault();
      inputRef.current[k] = down;
    };
    const kd = onKey(true);
    const ku = onKey(false);
    const blur = () => {
      const i = inputRef.current;
      i.left = i.right = i.up = i.down = i.fire = i.bomb = false;
      i.pointer = null;
      if (game.phase === "playing") game.phase = "paused";
    };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    window.addEventListener("blur", blur);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      window.removeEventListener("blur", blur);
    };
  }, []);

  // 터치/마우스 드래그: 기체 이동 + 자동 레이저
  const toLogical = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * W,
      y: ((ev.clientY - rect.top) / rect.height) * H,
    };
  };

  const phase = hud?.phase ?? "title";

  return (
    <div className="flex w-full flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-center">
      <div className="relative">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          className="block aspect-[3/4] h-[min(82vh,640px)] max-w-[95vw] touch-none rounded-xl border border-border bg-black shadow-2xl outline-none"
          onPointerDown={(ev) => {
            if (gameRef.current?.phase !== "playing") return;
            ev.currentTarget.setPointerCapture(ev.pointerId);
            inputRef.current.pointer = toLogical(ev);
          }}
          onPointerMove={(ev) => {
            if (inputRef.current.pointer) inputRef.current.pointer = toLogical(ev);
          }}
          onPointerUp={() => (inputRef.current.pointer = null)}
          onPointerCancel={() => (inputRef.current.pointer = null)}
        />

        {phase !== "playing" && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/45 p-6 backdrop-blur-[2px]">
            <Card className="w-full max-w-xs text-center">
              <CardHeader>
                <CardTitle className="font-mono text-2xl tracking-widest">
                  {phase === "title" && "SKY STRATA"}
                  {phase === "paused" && "PAUSED"}
                  {phase === "gameover" && "GAME OVER"}
                </CardTitle>
                <CardDescription>
                  {phase === "title" && "공중은 레이저로, 지상은 폭탄으로 돌파하라"}
                  {phase === "paused" && "P 또는 Esc로 계속"}
                  {phase === "gameover" &&
                    `점수 ${hud?.score.toLocaleString()} · 스테이지 ${hud?.stage}`}
                </CardDescription>
              </CardHeader>
              <CardFooter className="justify-center">
                {phase === "paused" ? (
                  <Button onClick={togglePause}>
                    <Play /> 계속하기
                  </Button>
                ) : (
                  <Button onClick={start}>
                    {phase === "title" ? <Play /> : <RotateCcw />}
                    {phase === "title" ? "게임 시작" : "다시 하기"}
                  </Button>
                )}
              </CardFooter>
            </Card>
          </div>
        )}
      </div>

      <div className="flex w-full max-w-[480px] flex-col gap-4 lg:w-72">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="font-mono">SCORE</span>
              <Badge variant="secondary">STAGE {hud?.stage ?? 1}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 font-mono">
            <div className="text-3xl font-bold tabular-nums">
              {(hud?.score ?? 0).toLocaleString()}
            </div>
            <div className="text-sm text-muted-foreground tabular-nums">
              HI {(hud?.hiScore ?? 0).toLocaleString()} · {hud?.distance ?? 0}m
            </div>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.max(0, hud?.lives ?? 3) }).map((_, i) => (
                <Heart key={i} className="size-5 fill-red-500 text-red-500" />
              ))}
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Zap className="size-4 text-cyan-400" /> POWER
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={`h-2 w-6 rounded-sm ${
                    (hud?.power ?? 1) >= n ? "bg-cyan-400" : "bg-muted"
                  }`}
                />
              ))}
            </div>
            {hud?.bossHp != null && (
              <div className="flex flex-col gap-1">
                <span className="text-sm text-red-400">BOSS</span>
                <Progress value={hud.bossHp} />
              </div>
            )}
          </CardContent>
          <CardFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={togglePause}
              disabled={phase === "title" || phase === "gameover"}
            >
              {phase === "paused" ? <Play /> : <Pause />}
              {phase === "paused" ? "계속" : "일시정지"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="lg:hidden"
              onPointerDown={() => (inputRef.current.bomb = true)}
              onPointerUp={() => (inputRef.current.bomb = false)}
              onPointerLeave={() => (inputRef.current.bomb = false)}
            >
              <Bomb /> 폭탄
            </Button>
          </CardFooter>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle>조작법</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
            <kbd className="font-mono text-muted-foreground">←↑↓→ / WASD</kbd>
            <span>이동</span>
            <kbd className="font-mono text-muted-foreground">Z / Space</kbd>
            <span className="flex items-center gap-1">
              <Zap className="size-3.5" /> 공중 레이저
            </span>
            <kbd className="font-mono text-muted-foreground">X</kbd>
            <span className="flex items-center gap-1">
              <Crosshair className="size-3.5" /> 조준점에 폭탄
            </span>
            <kbd className="font-mono text-muted-foreground">P / Esc</kbd>
            <span>일시정지</span>
            <span className="col-span-2 pt-1 text-xs text-muted-foreground">
              조준점이 빨갛게 변하면 지상 목표 위입니다. P 아이템으로 화력 강화. 터치:
              드래그로 이동·자동 사격.
            </span>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
