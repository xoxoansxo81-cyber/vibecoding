"use client";

import { Trash2 } from "lucide-react";
import { deletePost } from "@/app/actions/posts";
import { Button } from "@/components/ui/button";

export function DeletePostButton({ id }: { id: string }) {
  return (
    <form
      action={deletePost.bind(null, id)}
      onSubmit={(e) => {
        if (!confirm("이 게시글을 삭제할까요?")) e.preventDefault();
      }}
    >
      <Button type="submit" variant="destructive" size="sm">
        <Trash2 />
        삭제
      </Button>
    </form>
  );
}
