import { NextResponse, type NextRequest } from "next/server";
import { decrypt, SESSION_COOKIE } from "@/lib/session";

const publicRoutes = ["/login", "/signup"];

// 낙관적 인증 검사: 쿠키만 확인하고, 실제 권한 확인은 서버 코드(dal.ts)에서 다시 한다
export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isPublic = publicRoutes.includes(path);

  const session = await decrypt(req.cookies.get(SESSION_COOKIE)?.value);

  if (!isPublic && !session?.userId) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }
  if (isPublic && session?.userId) {
    return NextResponse.redirect(new URL("/board", req.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|jpg|jpeg|ico)$).*)"],
};
