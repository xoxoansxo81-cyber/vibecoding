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
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">게시판</h1>
          <p className="text-sm text-muted-foreground">전체 {posts.length}개의 글</p>
        </div>
        <Link href="/board/new" className={buttonVariants()}>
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
                <TableRow>
                  <TableHead className="w-16 pl-4 text-center">번호</TableHead>
                  <TableHead>제목</TableHead>
                  <TableHead className="w-32">작성자</TableHead>
                  <TableHead className="w-44 pr-4">작성일</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {posts.map((post, i) => (
                  <TableRow key={post.id}>
                    <TableCell className="pl-4 text-center text-muted-foreground">
                      {posts.length - i}
                    </TableCell>
                    <TableCell>
                      <Link href={`/board/${post.id}`} className="font-medium hover:underline">
                        {post.title}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1.5">
                        {post.authorName}
                        {post.authorId === user.id && <Badge variant="secondary">나</Badge>}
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
