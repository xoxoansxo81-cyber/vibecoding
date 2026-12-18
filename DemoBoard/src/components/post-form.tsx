"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle } from "lucide-react";
import type { FormState } from "@/lib/definitions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  heading: string;
  submitLabel: string;
  cancelHref: string;
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  defaultValues?: { title: string; content: string };
};

export function PostForm({ heading, submitLabel, cancelHref, action, defaultValues }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const values = state?.values ?? defaultValues;

  return (
    <Card className="border-t-4 border-t-primary">
      <CardHeader>
        <CardTitle className="text-xl font-extrabold">{heading}</CardTitle>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="flex flex-col gap-4">
          {state?.message && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="title">제목</Label>
            <Input
              id="title"
              name="title"
              defaultValue={values?.title}
              aria-invalid={!!state?.errors?.title}
              placeholder="제목을 입력하세요"
            />
            {state?.errors?.title && (
              <p className="text-sm text-destructive">{state.errors.title[0]}</p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="content">내용</Label>
            <Textarea
              id="content"
              name="content"
              rows={12}
              defaultValue={values?.content}
              aria-invalid={!!state?.errors?.content}
              placeholder="내용을 입력하세요"
            />
            {state?.errors?.content && (
              <p className="text-sm text-destructive">{state.errors.content[0]}</p>
            )}
          </div>
        </CardContent>
        <CardFooter className="mt-6 justify-end gap-2">
          <Link href={cancelHref} className={buttonVariants({ variant: "outline" })}>
            취소
          </Link>
          <Button type="submit" className="font-bold" disabled={pending}>
            {pending ? "저장 중..." : submitLabel}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
