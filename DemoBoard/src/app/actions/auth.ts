"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import * as z from "zod";
import { AuthSchema, SignupSchema, type FormState } from "@/lib/definitions";
import { createUser, findUserByUsername } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";

export async function signup(_state: FormState, formData: FormData): Promise<FormState> {
  const raw = {
    username: String(formData.get("username") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  };
  const parsed = SignupSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      errors: z.flattenError(parsed.error).fieldErrors,
      values: { username: raw.username },
    };
  }

  const { username, password } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await createUser(username, passwordHash);
  if (!user) {
    return {
      errors: { username: ["이미 사용 중인 아이디입니다."] },
      values: { username },
    };
  }

  await createSession(user.id, user.username);
  redirect("/board");
}

export async function login(_state: FormState, formData: FormData): Promise<FormState> {
  const raw = {
    username: String(formData.get("username") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const parsed = AuthSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      message: "아이디 또는 비밀번호가 올바르지 않습니다.",
      values: { username: raw.username },
    };
  }

  const user = await findUserByUsername(parsed.data.username);
  const ok = user && (await bcrypt.compare(parsed.data.password, user.passwordHash));
  if (!user || !ok) {
    return {
      message: "아이디 또는 비밀번호가 올바르지 않습니다.",
      values: { username: raw.username },
    };
  }

  await createSession(user.id, user.username);
  redirect("/board");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
