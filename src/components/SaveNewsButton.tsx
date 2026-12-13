"use client";

import { useState, useTransition } from "react";
import { saveToNotion } from "@/app/actions/notion";

const FAILED = "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.";

// "뉴스 저장" → "저장 중…" → "✓ 저장됨" (ui.md §4.3)
export default function SaveNewsButton({
  articleId,
  notionPageUrl,
}: {
  articleId: number;
  notionPageUrl: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [savedUrl, setSavedUrl] = useState(notionPageUrl);
  const [error, setError] = useState<string | null>(null);
  const url = notionPageUrl ?? savedUrl;

  function handleClick() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await saveToNotion(articleId);
        if (result.ok) setSavedUrl(result.notionPageUrl);
        else setError(result.error);
      } catch {
        setError(FAILED);
      }
    });
  }

  return (
    <>
      {url ? (
        <>
          <button
            type="button"
            disabled
            className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 disabled:cursor-not-allowed dark:bg-emerald-950/50 dark:text-emerald-400"
          >
            ✓ 저장됨
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded text-sm font-medium text-indigo-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-400"
          >
            Notion ↗
          </a>
        </>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          disabled={pending}
          className="rounded-full border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {pending ? "저장 중…" : "뉴스 저장"}
        </button>
      )}
      {/* 오류는 액션 영역 아래 한 줄 전체를 쓴다 */}
      {error && (
        <p role="alert" className="order-last w-full text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </>
  );
}
