import "server-only";
import { auth } from "@clerk/nextjs/server";
import { asc, desc, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  articleSources,
  articles,
  categories,
  notionSaves,
} from "@/db/schema";

// 카드 한 장에 필요한 정보 (클라이언트로 넘기므로 직렬화 가능한 값만 둔다)
export type NewsItem = {
  id: number;
  titleKo: string;
  summaryKo: string;
  categoryId: number | null;
  categoryName: string | null;
  publishedIso: string | null;
  publishedLabel: string | null;
  sources: { source: string; url: string }[];
  notionPageUrl: string | null;
};

export type CategoryItem = { id: number; name: string };

export type DashboardData = {
  categories: CategoryItem[];
  news: NewsItem[];
};

// 로그인한 사용자의 카테고리와 저장된 뉴스를 최신순으로 가져온다.
// userId는 세션에서만 얻는다 (외부에서 다른 사용자 id를 넘길 수 없게).
export async function getDashboardData(): Promise<DashboardData> {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const [categoryRows, articleRows, sourceRows, notionRows] = await Promise.all(
    [
      db
        .select({ id: categories.id, name: categories.name })
        .from(categories)
        .where(eq(categories.userId, userId))
        .orderBy(asc(categories.createdAt), asc(categories.id)),
      db
        .select()
        .from(articles)
        .where(eq(articles.userId, userId))
        // 발행일 최신순, 발행일이 없으면 뒤로 보내고 저장 시각 순
        .orderBy(
          sql`${articles.publishedAt} desc nulls last`,
          desc(articles.savedAt),
        ),
      db
        .select({
          articleId: articleSources.articleId,
          source: articleSources.source,
          url: articleSources.url,
        })
        .from(articleSources)
        .where(eq(articleSources.userId, userId))
        .orderBy(asc(articleSources.id)),
      // notion_saves에는 userId가 없으므로 articles와 조인해 사용자 조건을 건다
      db
        .select({
          articleId: notionSaves.articleId,
          url: notionSaves.notionPageUrl,
        })
        .from(notionSaves)
        .innerJoin(articles, eq(notionSaves.articleId, articles.id))
        .where(eq(articles.userId, userId))
        .orderBy(desc(notionSaves.savedAt)),
    ],
  );

  const categoryNames = new Map(categoryRows.map((c) => [c.id, c.name]));

  const sourcesByArticle = new Map<number, NewsItem["sources"]>();
  for (const s of sourceRows) {
    const list = sourcesByArticle.get(s.articleId) ?? [];
    list.push({ source: s.source, url: s.url });
    sourcesByArticle.set(s.articleId, list);
  }

  // 최신 저장 기록 하나만 쓴다 (savedAt 내림차순이므로 처음 본 것)
  const notionByArticle = new Map<number, string>();
  for (const n of notionRows) {
    if (!notionByArticle.has(n.articleId)) notionByArticle.set(n.articleId, n.url);
  }

  const currentYear = seoulYear(new Date());

  return {
    categories: categoryRows,
    news: articleRows.map((a) => ({
      id: a.id,
      titleKo: a.titleKo,
      summaryKo: a.summaryKo,
      categoryId: a.categoryId,
      categoryName:
        a.categoryId === null ? null : (categoryNames.get(a.categoryId) ?? null),
      publishedIso: a.publishedAt?.toISOString() ?? null,
      publishedLabel: a.publishedAt
        ? formatPublished(a.publishedAt, currentYear)
        : null,
      sources: sourcesByArticle.get(a.id) ?? [],
      notionPageUrl: notionByArticle.get(a.id) ?? null,
    })),
  };
}

// 날짜는 서버에서 한국 시간 기준으로 문자열로 만든다 (하이드레이션 불일치 방지)
function seoulYear(date: Date): number {
  return Number(
    new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul",
      year: "numeric",
    })
      .formatToParts(date)
      .find((p) => p.type === "year")?.value,
  );
}

// ui.md §4.1: 올해면 "12월 7일", 아니면 "2025년 12월 7일"
function formatPublished(date: Date, currentYear: number): string {
  const sameYear = seoulYear(date) === currentYear;
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    ...(sameYear ? {} : { year: "numeric" }),
    month: "long",
    day: "numeric",
  }).format(date);
}
