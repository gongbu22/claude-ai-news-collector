"use client";

import { useState, useTransition, type FormEvent } from "react";
import { addCategory } from "@/app/actions/categories";

// "all": 전체, "none": 미분류(categoryId null), 숫자: 카테고리 id
export type CategoryKey = "all" | "none" | number;

export type FilterChip = { key: CategoryKey; label: string; count: number };

const chipBase =
  "rounded-full px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";
const chipSelected = "bg-indigo-600 text-white dark:bg-indigo-500";
const chipIdle =
  "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800";

// ui.md §3.3 카테고리 바: 전체 → 카테고리들 → 미분류 → 카테고리 추가
export default function CategoryFilter({
  chips,
  selected,
  onSelect,
}: {
  chips: FilterChip[];
  selected: CategoryKey;
  onSelect: (key: CategoryKey) => void;
}) {
  return (
    <div className="flex flex-wrap items-start gap-2" role="toolbar" aria-label="카테고리 필터">
      {chips.map((chip) => {
        const isSelected = chip.key === selected;
        return (
          <button
            key={String(chip.key)}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(chip.key)}
            className={`${chipBase} ${isSelected ? chipSelected : chipIdle}`}
          >
            {chip.label}
            <span className={`ml-1 ${isSelected ? "opacity-80" : "text-zinc-400"}`}>
              {chip.count}
            </span>
          </button>
        );
      })}
      <AddCategoryChip />
    </div>
  );
}

// 버튼을 누르면 그 자리에서 입력 칩으로 바뀐다 (모달 없음)
function AddCategoryChip() {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function close() {
    setEditing(false);
    setName("");
    setError(null);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await addCategory(name);
      if (result.ok) close();
      else setError(result.error);
    });
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`${chipBase} border border-dashed border-zinc-300 text-zinc-500 hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-indigo-500 dark:hover:text-indigo-400`}
      >
        + 카테고리 추가
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <form
        onSubmit={handleSubmit}
        onKeyDown={(e) => e.key === "Escape" && close()}
        // 폼 바깥으로 포커스가 나가면 취소 (저장 중에는 유지)
        onBlur={(e) => {
          if (!pending && !e.currentTarget.contains(e.relatedTarget)) close();
        }}
        className="flex items-center gap-1 rounded-full border border-indigo-400 bg-white py-0.5 pr-1 pl-3.5 dark:bg-zinc-900"
      >
        <input
          autoFocus
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          placeholder="카테고리 이름"
          maxLength={20}
          aria-label="새 카테고리 이름"
          aria-invalid={error !== null}
          disabled={pending}
          className="w-28 bg-transparent text-sm outline-none placeholder:text-zinc-400"
        />
        <button
          type="submit"
          disabled={pending || !name.trim()}
          className="rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          {pending ? "추가 중…" : "추가"}
        </button>
      </form>
      {error && (
        <p role="alert" className="pl-3.5 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
