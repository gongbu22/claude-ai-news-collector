"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh } from "next/cache";
import { db } from "@/db";
import { categories } from "@/db/schema";

export type AddCategoryResult = { ok: true } | { ok: false; error: string };

const MAX_NAME_LENGTH = 20;

// 카테고리 추가: 같은 사용자 안에서 이름이 겹치면 거절한다
export async function addCategory(name: string): Promise<AddCategoryResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "로그인이 필요합니다" };

  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: "카테고리 이름을 입력해 주세요" };
  if (trimmed.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `이름은 ${MAX_NAME_LENGTH}자 이하로 입력해 주세요` };
  }

  const inserted = await db
    .insert(categories)
    .values({ userId, name: trimmed })
    .onConflictDoNothing({ target: [categories.userId, categories.name] })
    .returning({ id: categories.id });

  if (inserted.length === 0) {
    return { ok: false, error: "이미 있는 카테고리입니다" };
  }

  // 현재 화면을 다시 그려 새 카테고리를 반영한다
  refresh();
  return { ok: true };
}
