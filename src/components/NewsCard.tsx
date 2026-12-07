import type { NewsItem } from "@/lib/dashboard";

// ui.md §4 뉴스 카드
export default function NewsCard({ item }: { item: NewsItem }) {
  // 같은 소스가 두 번 들어와도 출처 이름은 한 번만 표시
  const sourceNames = [...new Set(item.sources.map((s) => s.source))];

  return (
    <article className="flex h-full flex-col rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
      {/* 카테고리 배지 */}
      <div className="flex items-center gap-2">
        {item.categoryName ? (
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {item.categoryName}
          </span>
        ) : (
          <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
            미분류
          </span>
        )}
      </div>

      {/* 제목·요약 */}
      <h2 className="mt-3 text-lg font-semibold leading-snug break-keep text-zinc-900 dark:text-zinc-100">
        {item.titleKo}
      </h2>
      <p className="mt-2 flex-1 text-[15px] leading-relaxed break-keep text-zinc-600 dark:text-zinc-400">
        {item.summaryKo}
      </p>

      {/* 출처·발행일 */}
      {(sourceNames.length > 0 || item.publishedLabel) && (
        <p className="mt-4 text-xs text-zinc-500">
          {sourceNames.join(" · ")}
          {sourceNames.length > 0 && item.publishedLabel && " · "}
          {item.publishedLabel && item.publishedIso && (
            <time dateTime={item.publishedIso}>{item.publishedLabel}</time>
          )}
        </p>
      )}

      {/* 액션: DB에서 읽은 뉴스이므로 항상 "저장됨" */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
          ✓ 저장됨
        </span>
        {item.notionPageUrl && (
          <a
            href={item.notionPageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-emerald-950/50 dark:text-emerald-400"
          >
            ✓ Notion 저장됨 ↗
          </a>
        )}
        <OriginalLinks sources={item.sources} />
      </div>
    </article>
  );
}

// ui.md §4.2: 소스가 하나면 "원문보기", 여러 개면 소스별 링크
function OriginalLinks({ sources }: { sources: NewsItem["sources"] }) {
  if (sources.length === 0) return null;

  const linkClass =
    "rounded font-medium text-indigo-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-400";

  if (sources.length === 1) {
    return (
      <a
        href={sources[0].url}
        target="_blank"
        rel="noopener noreferrer"
        className={`ml-auto text-sm ${linkClass}`}
      >
        원문보기 ↗
      </a>
    );
  }

  return (
    <div className="ml-auto flex items-center gap-1 text-sm">
      <span className="text-zinc-500">원문</span>
      {sources.map((s, i) => (
        <span key={s.url} className="flex items-center gap-1">
          {i > 0 && <span className="text-zinc-300 dark:text-zinc-600">/</span>}
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            {s.source} ↗
          </a>
        </span>
      ))}
    </div>
  );
}
