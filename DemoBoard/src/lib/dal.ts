import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { decrypt, SESSION_COOKIE } from "@/lib/session";
import { findUserById } from "@/lib/db";

/** 현재 로그인한 사용자 (없으면 null) */
export const getCurrentUser = cache(async () => {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await decrypt(cookie);
  if (!session?.userId) return null;
  const user = await findUserById(session.userId);
  if (!user) return null;
  return { id: user.id, username: user.username };
});

/** 로그인 필수: 없으면 /login 으로 이동 */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
