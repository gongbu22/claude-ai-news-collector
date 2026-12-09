"use client";

import { useState } from "react";
import CategoryFilter, {
  type CategoryKey,
  type FilterChip,
} from "@/components/CategoryFilter";
import NewsCard from "@/components/NewsCard";
import type { DashboardData } from "@/lib/dashboard";

// 한 페이지에 보여 줄 카드 수 (3열 그리드에서 3줄)
const PAGE_SIZE = 9;

// 카테고리 필터 + 뉴스 카드 목록 (필터는 받아 온 데이터 안에서 바로 거른다)
export default function Dashboard({ data }: { data: DashboardData }) {
  const [selected, setSelected] = useState<CategoryKey>("all");
  const [page, setPage] = useState(1);
  const { categories, news } = data;

  const uncategorizedCount = news.filter((n) => n.categoryId === null).length;
  const chips: FilterChip[] = [
    { key: "all", label: "전체", count: news.length },
    ...categories.map((c) => ({
      key: c.id,
      label: c.name,
      count: news.filter((n) => n.categoryId === c.id).length,
    })),
    // 미분류는 해당 뉴스가 있을 때만 표시
    ...(uncategorizedCount > 0
      ? [{ key: "none" as const, label: "미분류", count: uncategorizedCount }]
      : []),
  ];

  // 선택한 카테고리가 사라졌으면(삭제 등) 전체로 돌아간다
  const active = chips.some((c) => c.key === selected) ? selected : "all";
  const visible =
    active === "all"
      ? news
      : news.filter((n) =>
          active === "none" ? n.categoryId === null : n.categoryId === active,
        );

  // 페이지 나누기: 뉴스가 줄어(삭제 등) 현재 페이지가 없어지면 마지막 페이지로 맞춘다
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function handleSelect(key: CategoryKey) {
    setSelected(key);
    setPage(1); // 카테고리를 바꾸면 첫 페이지부터
  }

  function handlePageChange(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <CategoryFilter chips={chips} selected={active} onSelect={handleSelect} />

      {visible.length === 0 ? (
        <EmptyState
          title={
            news.length === 0
              ? "아직 저장한 뉴스가 없습니다"
              : "이 카테고리에 해당하는 뉴스가 없습니다"
          }
          description={
            news.length === 0
              ? "뉴스를 저장하면 이곳에 최신순으로 표시됩니다."
              : "다른 카테고리를 선택해 보세요."
          }
        />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
            {pageItems.map((item) => (
              <li key={item.id}>
                <NewsCard item={item} />
              </li>
            ))}
          </ul>
          <Pagination
            current={currentPage}
            total={totalPages}
            onChange={handlePageChange}
          />
        </>
      )}
    </>
  );
}

// 현재 페이지 주변만 보여 주고 나머지는 "…"로 줄인다 (예: 1 … 4 5 6 … 12)
function pageList(current: number, total: number): (number | "gap")[] {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push("gap");
    result.push(p);
  });
  return result;
}

function Pagination({
  current,
  total,
  onChange,
}: {
  current: number;
  total: number;
  onChange: (page: number) => void;
}) {
  if (total <= 1) return null;

  const base =
    "rounded-full px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";
  const idle =
    "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800";
  const disabled = "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white dark:disabled:hover:bg-zinc-900";

  return (
    <nav
      aria-label="페이지 이동"
      className="mt-2 flex flex-wrap items-center justify-center gap-2"
    >
      <button
        type="button"
        onClick={() => onChange(current - 1)}
        disabled={current === 1}
        className={`${base} ${idle} ${disabled}`}
      >
        이전
      </button>
      {pageList(current, total).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-sm text-zinc-500">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === current ? "page" : undefined}
            aria-label={`${p}페이지`}
            className={`${base} ${
              p === current ? "bg-indigo-600 text-white dark:bg-indigo-500" : idle
            }`}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(current + 1)}
        disabled={current === total}
        className={`${base} ${idle} ${disabled}`}
      >
        다음
      </button>
    </nav>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-300 px-6 py-16 text-center dark:border-zinc-700">
      <p className="text-base font-medium text-zinc-700 dark:text-zinc-300">{title}</p>
      <p className="mt-1 text-sm text-zinc-500">{description}</p>
    </div>
  );
}
