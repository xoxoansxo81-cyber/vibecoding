import "server-only";
import { neon } from "@neondatabase/serverless";

export type User = {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
};

export type Post = {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
};

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL 환경 변수가 설정되지 않았습니다. (.env 확인)");
}

// Neon PostgreSQL (HTTP 드라이버). 테이블은 `npm run db:init` 으로 생성한다.
const sql = neon(process.env.DATABASE_URL);

type Row = Record<string, unknown>;

const iso = (v: unknown) => new Date(v as string | Date).toISOString();

function toUser(r: Row): User {
  return {
    id: r.id as string,
    username: r.username as string,
    passwordHash: r.password_hash as string,
    createdAt: iso(r.created_at),
  };
}

function toPost(r: Row): Post {
  return {
    id: r.id as string,
    title: r.title as string,
    content: r.content as string,
    authorId: r.author_id as string,
    authorName: r.author_name as string,
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// 잘못된 형식의 id 로 uuid 컬럼을 조회하면 Postgres 오류가 나므로 미리 걸러낸다
const isUuid = (id: string) => UUID_RE.test(id);

/* ---------- Users ---------- */

export async function findUserByUsername(username: string) {
  const rows = await sql`SELECT * FROM users WHERE lower(username) = lower(${username}) LIMIT 1`;
  return rows[0] ? toUser(rows[0]) : undefined;
}

export async function findUserById(id: string) {
  if (!isUuid(id)) return undefined;
  const rows = await sql`SELECT * FROM users WHERE id = ${id} LIMIT 1`;
  return rows[0] ? toUser(rows[0]) : undefined;
}

/** 아이디가 이미 있으면 null */
export async function createUser(username: string, passwordHash: string) {
  const rows = await sql`
    INSERT INTO users (username, password_hash)
    VALUES (${username}, ${passwordHash})
    ON CONFLICT DO NOTHING
    RETURNING *`;
  return rows[0] ? toUser(rows[0]) : null;
}

/* ---------- Posts ---------- */

export async function listPosts() {
  const rows = await sql`
    SELECT p.*, u.username AS author_name
    FROM posts p JOIN users u ON u.id = p.author_id
    ORDER BY p.created_at DESC`;
  return rows.map(toPost);
}

export async function getPost(id: string) {
  if (!isUuid(id)) return undefined;
  const rows = await sql`
    SELECT p.*, u.username AS author_name
    FROM posts p JOIN users u ON u.id = p.author_id
    WHERE p.id = ${id}`;
  return rows[0] ? toPost(rows[0]) : undefined;
}

export async function createPost(input: {
  title: string;
  content: string;
  authorId: string;
  authorName: string;
}) {
  const rows = await sql`
    INSERT INTO posts (title, content, author_id)
    VALUES (${input.title}, ${input.content}, ${input.authorId})
    RETURNING *, ${input.authorName}::text AS author_name`;
  return toPost(rows[0]);
}

/** 작성자가 아니거나 글이 없으면 null */
export async function updatePost(
  id: string,
  authorId: string,
  input: { title: string; content: string }
) {
  if (!isUuid(id)) return null;
  const rows = await sql`
    UPDATE posts p
    SET title = ${input.title}, content = ${input.content}, updated_at = now()
    FROM users u
    WHERE p.id = ${id} AND p.author_id = ${authorId} AND u.id = p.author_id
    RETURNING p.*, u.username AS author_name`;
  return rows[0] ? toPost(rows[0]) : null;
}

export async function deletePost(id: string, authorId: string) {
  if (!isUuid(id)) return false;
  const rows = await sql`DELETE FROM posts WHERE id = ${id} AND author_id = ${authorId} RETURNING id`;
  return rows.length > 0;
}
