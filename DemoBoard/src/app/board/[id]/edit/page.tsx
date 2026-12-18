import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { PageFallback } from "@/components/page-fallback";
import { updatePost } from "@/app/actions/posts";
import { PostForm } from "@/components/post-form";
import { requireUser } from "@/lib/dal";
import { getPost } from "@/lib/db";

export const metadata = { title: "글 수정 | DemoBoard" };

export default function EditPostPage({ params }: PageProps<"/board/[id]/edit">) {
  return (
    <Suspense fallback={<PageFallback />}>
      <EditPost params={params} />
    </Suspense>
  );
}

async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const post = await getPost(id);
  if (!post) notFound();
  if (post.authorId !== user.id) redirect(`/board/${id}`);

  return (
    <PostForm
      heading="글 수정"
      submitLabel="저장"
      cancelHref={`/board/${id}`}
      action={updatePost.bind(null, id)}
      defaultValues={{ title: post.title, content: post.content }}
    />
  );
}
