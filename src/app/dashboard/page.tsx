import type { Metadata } from "next";
import { Suspense } from "react";
import Dashboard from "@/components/Dashboard";
import FetchNewsButton from "@/components/FetchNewsButton";
import Header from "@/components/Header";
import { getDashboardData } from "@/lib/dashboard";

export const metadata: Metadata = {
  title: "대시보드 · AI 뉴스 수집기",
};

export default function DashboardPage() {
  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">AI 뉴스 대시보드</h1>
            <p className="mt-1 text-sm text-zinc-500">
              저장한 TechCrunch · The Verge AI 뉴스를 최신순으로 보여줍니다
            </p>
          </div>
          <FetchNewsButton />
        </div>

        {/* 세션을 읽으므로 요청 시점에 스트리밍된다 */}
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardContent />
        </Suspense>
      </main>
    </>
  );
}

async function DashboardContent() {
  const data = await getDashboardData();
  return <Dashboard data={data} />;
}

// ui.md §6.1 스켈레톤
function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="뉴스를 불러오는 중" className="flex flex-col gap-6">
      <div className="flex gap-2">
        {["w-14", "w-20", "w-16"].map((w) => (
          <div
            key={w}
            className={`h-8 ${w} animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800`}
          />
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <li
            key={i}
            className="animate-pulse rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
            <div className="mt-4 h-5 w-4/5 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="mt-3 space-y-2">
              <div className="h-3.5 rounded bg-zinc-100 dark:bg-zinc-800" />
              <div className="h-3.5 rounded bg-zinc-100 dark:bg-zinc-800" />
              <div className="h-3.5 w-2/3 rounded bg-zinc-100 dark:bg-zinc-800" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
