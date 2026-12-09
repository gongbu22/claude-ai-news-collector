import "server-only";
import Parser from "rss-parser";

// 뉴스 소스는 이 두 개뿐이다 (PRD §2)
export const FEEDS = [
  {
    source: "TechCrunch",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
  },
  {
    source: "The Verge",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
  },
] as const;

export type FeedItem = {
  source: string;
  title: string;
  description: string; // HTML을 제거한 RSS 설명
  url: string; // 정규화된 URL
  author: string | null;
  publishedAt: Date;
};

export type CollectResult = {
  items: FeedItem[];
  failedSources: string[];
};

const WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_DESCRIPTION_LENGTH = 500;

const parser = new Parser({
  timeout: 10_000,
  headers: { "User-Agent": "ai-news-collector/0.1" },
});

// 쿼리스트링·해시·끝 슬래시를 제거한 URL (중복 판정 기준, PRD F5)
export function normalizeUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    u.search = "";
    u.hash = "";
    return u.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#8217;/g, "’")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

// 두 피드를 병렬로 받아 지난 24시간 안의 기사만 돌려준다.
// 한 소스가 실패해도 나머지는 살리고, 실패한 소스 이름을 함께 알린다.
export async function collectRecentNews(now = new Date()): Promise<CollectResult> {
  const cutoff = now.getTime() - WINDOW_MS;

  const settled = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const parsed = await parser.parseURL(feed.url);
      return parsed.items.flatMap((item): FeedItem[] => {
        const url = item.link ? normalizeUrl(item.link) : null;
        const title = item.title?.trim();
        // 발행일이 없으면 24시간 조건을 확인할 수 없으므로 제외한다
        const publishedAt = item.isoDate ? new Date(item.isoDate) : null;
        if (!url || !title || !publishedAt || Number.isNaN(publishedAt.getTime())) {
          return [];
        }
        if (publishedAt.getTime() < cutoff) return [];

        const rawDescription =
          item.contentSnippet ?? item.summary ?? item.content ?? "";
        return [
          {
            source: feed.source,
            title,
            description: truncate(stripHtml(rawDescription), MAX_DESCRIPTION_LENGTH),
            url,
            author: (item.creator ?? item.author)?.trim() || null,
            publishedAt,
          },
        ];
      });
    }),
  );

  const items: FeedItem[] = [];
  const failedSources: string[] = [];
  const seen = new Set<string>(); // 한 번의 수집 안에서 겹치는 URL 제거

  settled.forEach((result, i) => {
    if (result.status === "rejected") {
      failedSources.push(FEEDS[i].source);
      return;
    }
    for (const item of result.value) {
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      items.push(item);
    }
  });

  items.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  return { items, failedSources };
}
