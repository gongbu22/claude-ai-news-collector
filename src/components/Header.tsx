"use client";

import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";

// 화면이 만들어지는 대로 메뉴를 추가한다 (저장된 뉴스, 카테고리 관리)
const NAV = [{ href: "/dashboard", label: "대시보드" }];

// ui.md §3.1 공통 헤더
export default function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/dashboard" className="text-lg font-semibold tracking-tight">
          AI 뉴스 수집기
        </Link>
        <nav className="flex items-center gap-1 overflow-x-auto text-sm">
          {NAV.map(({ href, label }) => {
            const current = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 whitespace-nowrap transition ${
                  current
                    ? "font-medium text-zinc-900 dark:text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                {label}
              </Link>
            );
          })}
          <span className="ml-2 flex items-center">
            <UserButton />
          </span>
        </nav>
      </div>
    </header>
  );
}
