import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { requireUser } from "@/lib/dal";
import { getPost } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { PageFallback } from "@/components/page-fallback";
import { DeletePostButton } from "@/components/delete-post-button";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function PostPage({ params }: PageProps<"/board/[id]">) {
  return (
    <Suspense fallback={<PageFallback />}>
      <PostDetail params={params} />
    </Suspense>
  );
}

async function PostDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const post = await getPost(id);
  if (!post) notFound();

  const isOwner = post.authorId === user.id;
  const edited = post.updatedAt !== post.createdAt;

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/board"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "self-start" })}
      >
        <ArrowLeft />
        목록으로
      </Link>

      <Card className="border-t-4 border-t-primary">
        <CardHeader className="border-b">
          <CardTitle className="text-2xl font-extrabold">{post.title}</CardTitle>
          <CardDescription>
            {post.authorName} · {formatDate(post.createdAt)}
            {edited && ` (수정됨 ${formatDate(post.updatedAt)})`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="min-h-40 whitespace-pre-wrap leading-7">{post.content}</p>
        </CardContent>
        {isOwner && (
          <CardFooter className="justify-end gap-2 border-t">
            <Link
              href={`/board/${post.id}/edit`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Pencil />
              수정
            </Link>
            <DeletePostButton id={post.id} />
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
