import { createPost } from "@/app/actions/posts";
import { PostForm } from "@/components/post-form";
import { Suspense } from "react";
import { PageFallback } from "@/components/page-fallback";
import { requireUser } from "@/lib/dal";

export const metadata = { title: "글쓰기 | DemoBoard" };

export default function NewPostPage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <NewPost />
    </Suspense>
  );
}

async function NewPost() {
  await requireUser();
  return (
    <PostForm heading="새 글 작성" submitLabel="등록" cancelHref="/board" action={createPost} />
  );
}
