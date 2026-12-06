import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// 로그인 없이 볼 수 있는 곳은 홈("/")뿐이다.
// 홈은 비로그인 상태에서 데이터 없이 로그인 모달만 보여준다.
export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth();
  if (userId) return;

  const { pathname } = req.nextUrl;
  if (pathname === "/") return;

  // API는 401, 그 외 페이지는 홈(로그인 모달)으로 보낸다.
  if (pathname.startsWith("/api") || pathname.startsWith("/trpc")) {
    return NextResponse.json({ error: "로그인이 필요합니다" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/", req.url));
});

export const config = {
  matcher: [
    // Next.js 내부 파일과 정적 파일은 제외
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // API 라우트는 항상 실행
    "/(api|trpc)(.*)",
  ],
};
