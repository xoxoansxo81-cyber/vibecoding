"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import { PostSchema, type FormState } from "@/lib/definitions";
import { requireUser } from "@/lib/dal";
import * as db from "@/lib/db";

function readPostForm(formData: FormData) {
  return {
    title: String(formData.get("title") ?? ""),
    content: String(formData.get("content") ?? ""),
  };
}

export async function createPost(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = readPostForm(formData);
  const parsed = PostSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values: raw };
  }

  const post = await db.createPost({
    ...parsed.data,
    authorId: user.id,
    authorName: user.username,
  });
  revalidatePath("/board");
  redirect(`/board/${post.id}`);
}

export async function updatePost(
  id: string,
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  const user = await requireUser();
  const raw = readPostForm(formData);
  const parsed = PostSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values: raw };
  }

  const post = await db.updatePost(id, user.id, parsed.data);
  if (!post) {
    return { message: "수정 권한이 없거나 게시글이 존재하지 않습니다.", values: raw };
  }
  revalidatePath("/board");
  revalidatePath(`/board/${id}`);
  redirect(`/board/${id}`);
}

export async function deletePost(id: string) {
  const user = await requireUser();
  await db.deletePost(id, user.id);
  revalidatePath("/board");
  redirect("/board");
}
