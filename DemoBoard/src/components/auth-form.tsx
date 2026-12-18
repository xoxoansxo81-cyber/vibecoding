"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle } from "lucide-react";
import { login, signup } from "@/app/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Mode = "login" | "signup";

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return <p className="text-sm text-destructive">{messages[0]}</p>;
}

export function AuthForm({ mode }: { mode: Mode }) {
  const isSignup = mode === "signup";
  const [state, action, pending] = useActionState(isSignup ? signup : login, undefined);

  return (
    <Card className="w-full max-w-sm overflow-hidden border-t-4 border-t-primary shadow-lg">
      <CardHeader>
        <span className="mb-2 flex size-11 items-center justify-center rounded-xl bg-primary text-lg font-black text-secondary">
          D
        </span>
        <CardTitle className="text-2xl font-extrabold">{isSignup ? "회원가입" : "로그인"}</CardTitle>
        <CardDescription>
          {isSignup
            ? "아이디와 비밀번호만 입력하면 바로 가입됩니다."
            : "아이디와 비밀번호로 로그인하세요."}
        </CardDescription>
      </CardHeader>

      <form action={action}>
        <CardContent className="flex flex-col gap-4">
          {state?.message && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="username">아이디</Label>
            <Input
              id="username"
              name="username"
              autoComplete="username"
              defaultValue={state?.values?.username}
              aria-invalid={!!state?.errors?.username}
              required
            />
            <FieldError messages={state?.errors?.username} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="password">비밀번호</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              aria-invalid={!!state?.errors?.password}
              required
            />
            <FieldError messages={state?.errors?.password} />
          </div>

          {isSignup && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirmPassword">비밀번호 확인</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                aria-invalid={!!state?.errors?.confirmPassword}
                required
              />
              <FieldError messages={state?.errors?.confirmPassword} />
            </div>
          )}
        </CardContent>

        <CardFooter className="mt-6 flex flex-col gap-3">
          <Button type="submit" size="lg" className="h-11 w-full text-base font-bold" disabled={pending}>
            {pending ? "처리 중..." : isSignup ? "가입하기" : "로그인"}
          </Button>
          <p className="text-sm text-muted-foreground">
            {isSignup ? "이미 계정이 있나요? " : "계정이 없나요? "}
            <Link
              href={isSignup ? "/login" : "/signup"}
              className="font-semibold text-secondary underline decoration-primary decoration-2 underline-offset-4"
            >
              {isSignup ? "로그인" : "회원가입"}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
