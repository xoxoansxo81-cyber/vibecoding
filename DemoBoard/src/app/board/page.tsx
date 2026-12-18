import { Suspense } from "react";
import Link from "next/link";
import { PenSquare } from "lucide-react";
import { requireUser } from "@/lib/dal";
import { listPosts } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { PageFallback } from "@/components/page-fallback";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata = { title: "게시판 | DemoBoard" };

export default function BoardPage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <BoardList />
    </Suspense>
  );
}

async function BoardList() {
  const user = await requireUser();
  const posts = await listPosts();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between rounded-2xl bg-secondary px-6 py-6 text-secondary-foreground shadow-sm">
        <div>
          <p className="text-sm font-semibold text-primary">DemoBoard</p>
          <h1 className="text-2xl font-extrabold tracking-tight">게시판</h1>
          <p className="mt-1 text-sm text-secondary-foreground/70">
            전체 <span className="font-bold text-primary">{posts.length}</span>개의 글
          </p>
        </div>
        <Link href="/board/new" className={buttonVariants({ size: "lg", className: "h-10 px-4 font-bold" })}>
          <PenSquare />
          글쓰기
        </Link>
      </div>

      <Card className="py-0">
        <CardContent className="px-0">
          {posts.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              아직 게시글이 없습니다. 첫 글을 작성해 보세요!
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-accent/60 hover:bg-accent/60">
                  <TableHead className="w-16 pl-4 text-center">번호</TableHead>
                  <TableHead>제목</TableHead>
                  <TableHead className="w-32">작성자</TableHead>
                  <TableHead className="w-44 pr-4">작성일</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {posts.map((post, i) => (
                  <TableRow key={post.id} className="hover:bg-accent/30">
                    <TableCell className="pl-4 text-center text-muted-foreground">
                      {posts.length - i}
                    </TableCell>
                    <TableCell>
                      <Link href={`/board/${post.id}`} className="font-medium hover:underline hover:decoration-primary hover:decoration-2">
                        {post.title}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1.5">
                        {post.authorName}
                        {post.authorId === user.id && <Badge>나</Badge>}
                      </span>
                    </TableCell>
                    <TableCell className="pr-4 text-muted-foreground">
                      {formatDate(post.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
