import { Show, UserButton } from "@clerk/nextjs";
import LoginGate from "@/components/LoginGate";

export default function Home() {
  return (
    <>
      <Show when="signed-out">
        <LoginGate />
      </Show>
      <Show when="signed-in">
        <header className="flex items-center justify-between border-b border-black/10 px-6 py-4 dark:border-white/15">
          <span className="font-semibold">AI 뉴스 수집기</span>
          <UserButton />
        </header>
        <main className="flex flex-1 items-center justify-center text-zinc-500">
          {/* TODO: 뉴스 가져오기 + 카드 UI (구현 순서 3~4단계) */}
          로그인되었습니다.
        </main>
      </Show>
    </>
  );
}
