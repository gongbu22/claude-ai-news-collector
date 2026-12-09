"use client";

import { useState, useTransition } from "react";
import { fetchNews, type FetchNewsResult } from "@/app/actions/news";

// "뉴스 가져오기" 주 버튼 + 결과/오류 메시지 (ui.md §5, §6)
export default function FetchNewsButton() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<FetchNewsResult | null>(null);

  function handleClick() {
    setResult(null);
    startTransition(async () => {
      try {
        setResult(await fetchNews());
      } catch {
        setResult({
          ok: false,
          error: "뉴스를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.",
        });
      }
    });
  }

  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
      >
        {pending && (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
          />
        )}
        {pending ? "가져오는 중…" : "뉴스 가져오기"}
      </button>

      <div aria-live="polite" className="text-sm">
        {result?.ok === false && (
          <p role="alert" className="text-red-600 dark:text-red-400">
            {result.error}
          </p>
        )}
        {result?.ok === true && (
          <>
            <p className="text-zinc-600 dark:text-zinc-400">
              {result.added > 0
                ? `새 뉴스 ${result.added}건을 가져왔습니다`
                : "새 뉴스가 없습니다"}
            </p>
            {result.failedSources.length > 0 && (
              <p role="alert" className="text-red-600 dark:text-red-400">
                {result.failedSources.join(", ")} 수집에 실패했습니다
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
