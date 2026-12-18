import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/dal";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ClaudeSpark } from "@/components/claude-spark";

function Logo({ href }: { href: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <span className="flex size-9 items-center justify-center rounded-xl bg-secondary shadow-sm">
        <ClaudeSpark className="size-6" />
      </span>
      <span className="text-lg font-extrabold tracking-tight text-secondary">DemoBoard</span>
    </Link>
  );
}

function HeaderShell({ children }: { children: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-10 bg-primary shadow-sm">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
        {children}
      </div>
    </header>
  );
}

export function SiteHeaderFallback() {
  return (
    <HeaderShell>
      <Logo href="/" />
    </HeaderShell>
  );
}

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <HeaderShell>
      <Logo href={user ? "/board" : "/login"} />

      {user ? (
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 rounded-full bg-background/60 px-3 py-1 text-sm sm:flex">
            <UserRound className="size-4 text-secondary" />
            <span className="font-semibold">{user.username}</span>님
          </span>
          <form action={logout}>
            <Button type="submit" variant="secondary" size="sm">
              <LogOut />
              로그아웃
            </Button>
          </form>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hover:bg-background/50")}
          >
            로그인
          </Link>
          <Link href="/signup" className={buttonVariants({ variant: "secondary", size: "sm" })}>
            회원가입
          </Link>
        </div>
      )}
    </HeaderShell>
  );
}
