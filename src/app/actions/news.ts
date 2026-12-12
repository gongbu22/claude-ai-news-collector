"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { articleSources, articles, categories } from "@/db/schema";
import { analyzeArticles, type AnalyzeResult } from "@/lib/ai";
import { collectRecentNews, type FeedItem } from "@/lib/rss";

export type FetchNewsResult =
  | { ok: true; added: number; failedSources: string[] }
  | { ok: false; error: string };

// 한 번에 처리할 새 기사 수 (최신순)
const MAX_NEW_ARTICLES = 5;
const DEFAULT_CATEGORY = "기타";

// 같은 사건 중복(duplicateOf)을 따라가 대표 기사 id를 찾는다.
// 잘못된 id나 순환이면 자기 자신을 대표로 둬서 카드가 사라지지 않게 한다.
function resolvePrimary(id: string, byId: Map<string, AnalyzeResult>): string {
  const visited = new Set<string>([id]);
  let current = id;
  while (true) {
    const next = byId.get(current)?.duplicateOf;
    if (!next || !byId.has(next)) return current;
    if (visited.has(next)) return id; // 순환
    visited.add(next);
    current = next;
  }
}

// "뉴스 가져오기": 지난 24시간의 RSS 중 새 기사 최신 5개를 골라
// OpenAI로 번역·요약·분류한 뒤 articles에 저장한다.
export async function fetchNews(): Promise<FetchNewsResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "로그인이 필요합니다" };

  try {
    const { items, failedSources } = await collectRecentNews();

    // 두 소스가 모두 실패했으면 "새 뉴스 없음"과 구분해 오류로 알린다
    if (items.length === 0 && failedSources.length > 0) {
      return { ok: false, error: "뉴스를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요." };
    }

    // DB에 이미 있는 URL 제외 (이 사용자의 것만 조회)
    const existing = items.length
      ? await db
          .select({ url: articleSources.url })
          .from(articleSources)
          .where(
            and(
              eq(articleSources.userId, userId),
              inArray(
                articleSources.url,
                items.map((i) => i.url),
              ),
            ),
          )
      : [];
    const existingUrls = new Set(existing.map((e) => e.url));
    // items는 최신순이므로 앞에서 5개가 새 기사 중 최신 5개다
    const fresh = items.filter((i) => !existingUrls.has(i.url)).slice(0, MAX_NEW_ARTICLES);

    if (fresh.length === 0) return { ok: true, added: 0, failedSources };

    // 기존 카테고리를 모델에 알려 우선 재사용하게 한다
    const existingCategories = await db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(eq(categories.userId, userId));

    // 번역·요약·분류는 저장 전에 끝낸다. 실패하면 아무것도 저장하지 않는다 (다음에 처음부터 다시 시도).
    const itemById = new Map<string, FeedItem>();
    fresh.forEach((item, i) => itemById.set(`a${i + 1}`, item));

    let results: AnalyzeResult[];
    try {
      results = await analyzeArticles(
        [...itemById].map(([id, item]) => ({
          id,
          title: item.title,
          description: item.description,
          source: item.source,
        })),
        existingCategories.map((c) => c.name),
      );
    } catch (error) {
      console.error("OpenAI 번역·요약·분류 실패", error);
      return {
        ok: false,
        error: "번역·요약에 실패했습니다. 잠시 후 다시 시도해 주세요.",
      };
    }

    // 모델 출력 검증: 입력한 id가 빠짐없이 한 번씩 돌아와야 한다
    const byId = new Map(results.map((r) => [r.id, r]));
    if (
      results.length !== itemById.size ||
      byId.size !== itemById.size ||
      [...itemById.keys()].some((id) => !byId.has(id))
    ) {
      console.error("OpenAI 응답의 기사 id가 입력과 맞지 않음", results);
      return {
        ok: false,
        error: "번역·요약 결과가 올바르지 않습니다. 잠시 후 다시 시도해 주세요.",
      };
    }

    // 카테고리 이름 정리: 대소문자 무시하고 기존 것과 같으면 기존 이름을 쓴다
    // (isNewCategory를 그대로 믿지 않는다)
    const nameByKey = new Map(existingCategories.map((c) => [c.name.toLowerCase(), c.name]));
    const categoryNameOf = new Map<string, string>(); // 기사 id → 최종 카테고리 이름
    const newNames: string[] = [];
    for (const r of results) {
      const raw = r.category.trim() || DEFAULT_CATEGORY;
      const key = raw.toLowerCase();
      if (!nameByKey.has(key)) {
        nameByKey.set(key, raw);
        newNames.push(raw);
      }
      categoryNameOf.set(r.id, nameByKey.get(key)!);
    }

    // 새 카테고리 저장 후 다시 조회해 id를 얻는다 (동시 요청과 겹쳐도 unique 제약이 막는다)
    if (newNames.length > 0) {
      await db
        .insert(categories)
        .values(newNames.map((name) => ({ userId, name })))
        .onConflictDoNothing({ target: [categories.userId, categories.name] });
    }
    const allCategories = await db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(eq(categories.userId, userId));
    const categoryIdByKey = new Map(allCategories.map((c) => [c.name.toLowerCase(), c.id]));

    // 같은 사건으로 판정된 기사는 대표 기사 하나로 합치고, 원문 링크만 소스별로 늘린다
    const groups = new Map<string, string[]>(); // 대표 id → 합쳐질 기사 id들 (대표 포함)
    for (const id of itemById.keys()) {
      const primary = resolvePrimary(id, byId);
      groups.set(primary, [...(groups.get(primary) ?? []), id]);
    }

    // Neon HTTP 드라이버는 transaction이 없어서, 소스 저장에 실패하면 방금 넣은 기사를 지운다
    let added = 0;
    for (const [primaryId, memberIds] of groups) {
      const result = byId.get(primaryId)!;
      const primaryItem = itemById.get(primaryId)!;
      const categoryId =
        categoryIdByKey.get(categoryNameOf.get(primaryId)!.toLowerCase()) ?? null;

      const [article] = await db
        .insert(articles)
        .values({
          userId,
          titleKo: result.titleKo.trim() || primaryItem.title,
          summaryKo: result.summaryKo.trim() || primaryItem.description || primaryItem.title,
          originalTitle: primaryItem.title,
          categoryId,
          publishedAt: primaryItem.publishedAt,
        })
        .returning({ id: articles.id });

      let inserted = false;
      try {
        // 동시 요청으로 같은 URL이 먼저 들어갔다면 unique 제약이 막는다
        const rows = await db
          .insert(articleSources)
          .values(
            memberIds.map((id) => {
              const item = itemById.get(id)!;
              return {
                userId,
                articleId: article.id,
                source: item.source,
                url: item.url,
                author: item.author,
              };
            }),
          )
          .onConflictDoNothing({
            target: [articleSources.userId, articleSources.url],
          })
          .returning({ id: articleSources.id });
        inserted = rows.length > 0;
      } finally {
        if (!inserted) {
          await db
            .delete(articles)
            .where(and(eq(articles.id, article.id), eq(articles.userId, userId)));
        }
      }
      if (inserted) added++;
    }

    if (added > 0) refresh();
    return { ok: true, added, failedSources };
  } catch (error) {
    console.error("뉴스 가져오기 실패", error);
    return { ok: false, error: "뉴스를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }
}
