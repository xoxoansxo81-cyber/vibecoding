import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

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

type Data = { users: User[]; posts: Post[] };

// 데모용 파일 기반 저장소 (data/db.json)
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

let queue: Promise<unknown> = Promise.resolve();

async function readData(): Promise<Data> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    return JSON.parse(raw) as Data;
  } catch {
    return { users: [], posts: [] };
  }
}

async function writeData(data: Data) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmp, DB_FILE);
}

// 쓰기 작업을 순서대로 실행해 동시 요청 시 데이터 유실을 막는다
function mutate<T>(fn: (data: Data) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const data = await readData();
    const result = await fn(data);
    await writeData(data);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

/* ---------- Users ---------- */

export async function findUserByUsername(username: string) {
  const data = await readData();
  return data.users.find(
    (u) => u.username.toLowerCase() === username.toLowerCase()
  );
}

export async function findUserById(id: string) {
  const data = await readData();
  return data.users.find((u) => u.id === id);
}

export function createUser(username: string, passwordHash: string) {
  return mutate((data) => {
    if (
      data.users.some(
        (u) => u.username.toLowerCase() === username.toLowerCase()
      )
    ) {
      return null;
    }
    const user: User = {
      id: randomUUID(),
      username,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    data.users.push(user);
    return user;
  });
}

/* ---------- Posts ---------- */

export async function listPosts() {
  const data = await readData();
  return [...data.posts].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export async function getPost(id: string) {
  const data = await readData();
  return data.posts.find((p) => p.id === id);
}

export function createPost(input: {
  title: string;
  content: string;
  authorId: string;
  authorName: string;
}) {
  return mutate((data) => {
    const now = new Date().toISOString();
    const post: Post = { id: randomUUID(), ...input, createdAt: now, updatedAt: now };
    data.posts.push(post);
    return post;
  });
}

export function updatePost(
  id: string,
  authorId: string,
  input: { title: string; content: string }
) {
  return mutate((data) => {
    const post = data.posts.find((p) => p.id === id);
    if (!post || post.authorId !== authorId) return null;
    post.title = input.title;
    post.content = input.content;
    post.updatedAt = new Date().toISOString();
    return post;
  });
}

export function deletePost(id: string, authorId: string) {
  return mutate((data) => {
    const idx = data.posts.findIndex(
      (p) => p.id === id && p.authorId === authorId
    );
    if (idx === -1) return false;
    data.posts.splice(idx, 1);
    return true;
  });
}
