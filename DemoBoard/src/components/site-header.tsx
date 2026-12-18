import Link from "next/link";
import { LayoutList, LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/dal";
import { Button, buttonVariants } from "@/components/ui/button";

export function SiteHeaderFallback() {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-14 max-w-4xl items-center px-4 font-semibold">
        <LayoutList className="mr-2 size-5" />
        DemoBoard
      </div>
    </header>
  );
}

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
        <Link
          href={user ? "/board" : "/login"}
          className="flex items-center gap-2 font-semibold"
        >
          <LayoutList className="size-5" />
          DemoBoard
        </Link>

        {user ? (
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{user.username}</span>님
            </span>
            <form action={logout}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut />
                로그아웃
              </Button>
            </form>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              로그인
            </Link>
            <Link href="/signup" className={buttonVariants({ size: "sm" })}>
              회원가입
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
