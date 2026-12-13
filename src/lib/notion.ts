// Notion 데이터베이스에 뉴스를 저장한다 (REST API 직접 호출).
// DB·Clerk는 모른다. 서버에서만 import한다 (API 키를 읽는다).

const API = "https://api.notion.com/v1";
const NOTION_VERSION = "2022-06-28";
// Notion의 텍스트 조각 하나는 2000자까지
const TEXT_LIMIT = 2000;

export type NotionNews = {
  title: string;
  summary: string;
  category: string | null;
  publishedAt: Date | null;
  sources: { source: string; url: string }[];
};

function richText(content: string, url?: string) {
  return [
    {
      type: "text",
      text: {
        content: content.slice(0, TEXT_LIMIT),
        ...(url ? { link: { url } } : {}),
      },
    },
  ];
}

async function notionRequest(method: "POST" | "PATCH", path: string, body: unknown) {
  const apiKey = process.env.NOTION_API_KEY;
  if (!apiKey) throw new Error("NOTION_API_KEY가 설정되지 않았습니다 (.env.local 확인)");

  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    throw new Error(`Notion API 오류 ${response.status}: ${await response.text()}`);
  }
  return response.json();
}

// 데이터베이스 속성: 이름(title) · 텍스트 · 출처(url) · 카테고리(select) · 날짜
export async function createNewsPage(news: NotionNews): Promise<{ id: string; url: string }> {
  const databaseId = process.env.NOTION_DATABASE_ID;
  if (!databaseId) {
    throw new Error("NOTION_DATABASE_ID가 설정되지 않았습니다 (.env.local 확인)");
  }

  // select 옵션 이름에는 쉼표를 쓸 수 없고 100자까지다
  const category = news.category?.replaceAll(",", " ").trim().slice(0, 100);

  const page = await notionRequest("POST", "/pages", {
    parent: { database_id: databaseId },
    properties: {
      이름: { title: richText(news.title) },
      텍스트: { rich_text: richText(news.summary) },
      // url 속성은 하나만 담을 수 있어 첫 번째 원문 링크를 쓴다 (전체 링크는 본문에)
      출처: { url: news.sources[0]?.url ?? null },
      ...(category ? { 카테고리: { select: { name: category } } } : {}),
      ...(news.publishedAt
        ? { 날짜: { date: { start: news.publishedAt.toISOString() } } }
        : {}),
    },
    children: [
      { type: "paragraph", paragraph: { rich_text: richText(news.summary) } },
      ...news.sources.map((s) => ({
        type: "bulleted_list_item",
        bulleted_list_item: { rich_text: richText(`${s.source} 원문`, s.url) },
      })),
    ],
  });

  return { id: page.id, url: page.url };
}

// 저장 기록을 남기지 못했을 때 방금 만든 페이지를 휴지통으로 보낸다
export async function archivePage(pageId: string): Promise<void> {
  await notionRequest("PATCH", `/pages/${pageId}`, { archived: true });
}
