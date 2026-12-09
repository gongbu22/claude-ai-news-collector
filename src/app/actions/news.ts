"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { articleSources, articles } from "@/db/schema";
import { collectRecentNews } from "@/lib/rss";

export type FetchNewsResult =
  | { ok: true; added: number; failedSources: string[] }
  | { ok: false; error: string };

// "뉴스 가져오기": 지난 24시간의 RSS를 수집해 새 기사만 articles에 저장한다.
// 번역·요약·분류는 아직 없으므로 제목·요약 자리에는 원문 제목과 RSS 설명을 임시로 넣는다.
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
    const fresh = items.filter((i) => !existingUrls.has(i.url));

    // Neon HTTP 드라이버는 transaction이 없어서, 소스 저장에 실패하면 방금 넣은 기사를 지운다
    let added = 0;
    for (const item of fresh) {
      const [article] = await db
        .insert(articles)
        .values({
          userId,
          titleKo: item.title,
          summaryKo: item.description || item.title,
          originalTitle: item.title,
          publishedAt: item.publishedAt,
        })
        .returning({ id: articles.id });

      let inserted = false;
      try {
        // 동시 요청으로 같은 URL이 먼저 들어갔다면 unique 제약이 막는다
        const rows = await db
          .insert(articleSources)
          .values({
            userId,
            articleId: article.id,
            source: item.source,
            url: item.url,
            author: item.author,
          })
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
