"use client";

import { useClerk } from "@clerk/nextjs";
import { useEffect } from "react";

// 비로그인 사용자가 접속하면 로그인 모달을 바로 띄운다.
// 모달을 닫아도 다시 열 수 있도록 버튼도 함께 보여준다.
export default function LoginGate() {
  const { openSignIn, loaded } = useClerk();

  useEffect(() => {
    if (loaded) openSignIn({});
  }, [loaded, openSignIn]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">AI 뉴스 수집기</h1>
      <p className="max-w-md text-zinc-600 dark:text-zinc-400">
        해외 AI 뉴스를 한국어로 번역·요약해 카테고리별로 보여드립니다.
        시작하려면 로그인해 주세요.
      </p>
      <button
        type="button"
        onClick={() => openSignIn({})}
        className="rounded-full bg-foreground px-6 py-3 font-medium text-background transition-opacity hover:opacity-80"
      >
        로그인
      </button>
    </main>
  );
}
