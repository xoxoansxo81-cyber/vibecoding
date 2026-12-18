// Neon DB 테이블 생성 + (있으면) 예전 data/db.json 데이터 이전
// 실행: npm run db:init
import { existsSync, readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL 이 없습니다. .env 파일을 확인하세요.");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

await sql`
  CREATE TABLE IF NOT EXISTS users (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    username      text NOT NULL,
    password_hash text NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now()
  )`;
await sql`CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx ON users (lower(username))`;

await sql`
  CREATE TABLE IF NOT EXISTS posts (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title      text NOT NULL,
    content    text NOT NULL,
    author_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
await sql`CREATE INDEX IF NOT EXISTS posts_created_at_idx ON posts (created_at DESC)`;

console.log("✓ 테이블 준비 완료 (users, posts)");

const legacy = "data/db.json";
if (existsSync(legacy)) {
  const { users = [], posts = [] } = JSON.parse(readFileSync(legacy, "utf8"));
  for (const u of users) {
    await sql`
      INSERT INTO users (id, username, password_hash, created_at)
      VALUES (${u.id}, ${u.username}, ${u.passwordHash}, ${u.createdAt})
      ON CONFLICT DO NOTHING`;
  }
  for (const p of posts) {
    await sql`
      INSERT INTO posts (id, title, content, author_id, created_at, updated_at)
      VALUES (${p.id}, ${p.title}, ${p.content}, ${p.authorId}, ${p.createdAt}, ${p.updatedAt})
      ON CONFLICT DO NOTHING`;
  }
  console.log(`✓ ${legacy} 이전: 사용자 ${users.length}명, 게시글 ${posts.length}개 (이미 있는 항목은 건너뜀)`);
}

const [{ users, posts }] = await sql`
  SELECT (SELECT count(*) FROM users)::int AS users, (SELECT count(*) FROM posts)::int AS posts`;
console.log(`현재 DB: 사용자 ${users}명, 게시글 ${posts}개`);
