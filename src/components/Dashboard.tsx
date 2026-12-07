"use client";

import { useState } from "react";
import CategoryFilter, {
  type CategoryKey,
  type FilterChip,
} from "@/components/CategoryFilter";
import NewsCard from "@/components/NewsCard";
import type { DashboardData } from "@/lib/dashboard";

// 카테고리 필터 + 뉴스 카드 목록 (필터는 받아 온 데이터 안에서 바로 거른다)
export default function Dashboard({ data }: { data: DashboardData }) {
  const [selected, setSelected] = useState<CategoryKey>("all");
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

  return (
    <>
      <CategoryFilter chips={chips} selected={active} onSelect={setSelected} />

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
        <ul className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <li key={item.id}>
              <NewsCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </>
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
