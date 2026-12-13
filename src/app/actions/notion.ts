"use server";

import { auth } from "@clerk/nextjs/server";
import { and, asc, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { articleSources, articles, categories, notionSaves } from "@/db/schema";
import { archivePage, createNewsPage } from "@/lib/notion";

export type SaveToNotionResult =
  | { ok: true; notionPageUrl: string }
  | { ok: false; error: string };

const SAVE_FAILED = "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.";

// "뉴스 저장": 내 뉴스 하나를 Notion 데이터베이스에 저장하고 notion_saves에 기록한다
export async function saveToNotion(articleId: number): Promise<SaveToNotionResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "로그인이 필요합니다" };
  if (!Number.isInteger(articleId)) return { ok: false, error: SAVE_FAILED };

  try {
    // userId 조건을 걸어 다른 사용자의 뉴스는 저장할 수 없게 한다
    const [article] = await db
      .select({
        titleKo: articles.titleKo,
        summaryKo: articles.summaryKo,
        publishedAt: articles.publishedAt,
        category: categories.name,
      })
      .from(articles)
      .leftJoin(categories, eq(articles.categoryId, categories.id))
      .where(and(eq(articles.id, articleId), eq(articles.userId, userId)));
    if (!article) return { ok: false, error: "뉴스를 찾을 수 없습니다" };

    // 이미 저장한 뉴스면 새 페이지를 만들지 않는다
    const [saved] = await db
      .select({ url: notionSaves.notionPageUrl })
      .from(notionSaves)
      .where(eq(notionSaves.articleId, articleId))
      .limit(1);
    if (saved) {
      refresh();
      return { ok: true, notionPageUrl: saved.url };
    }

    const sources = await db
      .select({ source: articleSources.source, url: articleSources.url })
      .from(articleSources)
      .where(
        and(eq(articleSources.articleId, articleId), eq(articleSources.userId, userId)),
      )
      .orderBy(asc(articleSources.id));

    const page = await createNewsPage({
      title: article.titleKo,
      summary: article.summaryKo,
      category: article.category,
      publishedAt: article.publishedAt,
      sources,
    });

    // 기록에 실패하면 다시 눌렀을 때 중복 페이지가 생기므로 방금 만든 페이지를 치운다
    try {
      await db.insert(notionSaves).values({ articleId, notionPageUrl: page.url });
    } catch (error) {
      await archivePage(page.id);
      throw error;
    }

    refresh();
    return { ok: true, notionPageUrl: page.url };
  } catch (error) {
    console.error("Notion 저장 실패", error);
    return { ok: false, error: SAVE_FAILED };
  }
}
