import "server-only";
import OpenAI from "openai";

// 모델에 보내는 기사 한 건 (id는 이 호출 안에서만 쓰는 임시 ID)
export type AnalyzeInput = {
  id: string;
  title: string;
  description: string;
  source: string;
};

// 모델이 돌려주는 기사 한 건의 번역·요약·분류 결과
export type AnalyzeResult = {
  id: string;
  titleKo: string;
  summaryKo: string;
  category: string;
  isNewCategory: boolean;
  duplicateOf: string | null; // 같은 사건을 다룬 다른 기사의 id
};

// strict 모드는 최상위가 객체여야 해서 items로 감싼다. 모든 필드는 required.
const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          titleKo: { type: "string" },
          summaryKo: { type: "string" },
          category: { type: "string" },
          isNewCategory: { type: "boolean" },
          duplicateOf: { type: ["string", "null"] },
        },
        required: [
          "id",
          "titleKo",
          "summaryKo",
          "category",
          "isNewCategory",
          "duplicateOf",
        ],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
} as const;

const SYSTEM_PROMPT = `너는 해외 AI 뉴스를 한국어로 정리하는 편집자다.
입력으로 기사 목록(JSON)과 기존 카테고리 목록이 주어진다. 모든 기사에 대해 아래를 수행한다.

- titleKo: 자연스러운 한국어 제목.
- summaryKo: 한국어 요약 3~4문장. 입력의 title과 description에 있는 내용만 쓰고, 없는 사실을 지어내지 않는다.
- category: 짧은 한국어 카테고리 이름 (예: "모델 출시", "투자·인수", "정책·규제").
  - 기존 카테고리 중 맞는 것이 있으면 반드시 그 이름을 그대로 쓰고 isNewCategory는 false로 한다.
  - 어떤 기존 카테고리에도 맞지 않을 때만 새 이름을 만들고 isNewCategory를 true로 한다. 카테고리가 불필요하게 늘어나지 않게 한다.
- duplicateOf: 같은 사건을 다룬 다른 기사가 입력에 있으면 그중 하나의 id, 없으면 null. 서로 가리키지 않게, 한 기사만 대표로 두고 나머지가 그 id를 가리킨다.
- 회사·제품·모델명 같은 고유명사는 원어를 유지해도 된다.
- 입력의 모든 id를 정확히 한 번씩 출력한다.`;

let client: OpenAI | null = null;

function getClient(): OpenAI {
  // 키는 OPENAI_API_KEY에서 SDK가 직접 읽는다
  client ??= new OpenAI({ timeout: 60_000 });
  return client;
}

// 새 기사 묶음과 기존 카테고리 목록을 한 번의 호출로 보내 번역·요약·분류·중복 판정을 받는다.
// 호출이 실패하거나 응답이 불완전하면 예외를 던진다 (호출하는 쪽에서 저장하지 않고 오류로 처리).
export async function analyzeArticles(
  articles: AnalyzeInput[],
  existingCategories: string[],
): Promise<AnalyzeResult[]> {
  const model = process.env.OPENAI_MODEL;
  if (!model) throw new Error("OPENAI_MODEL이 설정되지 않았습니다 (.env.local 확인)");
  if (articles.length === 0) return [];

  const response = await getClient().responses.create({
    model,
    instructions: SYSTEM_PROMPT,
    input: JSON.stringify({ existingCategories, articles }),
    text: {
      format: {
        type: "json_schema",
        name: "news_analysis",
        schema: RESPONSE_SCHEMA,
        strict: true,
      },
    },
  });

  // 결과를 쓰기 전에 응답이 정상 완료됐는지 확인한다
  if (response.status !== "completed") {
    throw new Error(
      `OpenAI 응답이 완료되지 않았습니다: ${response.status} ${response.incomplete_details?.reason ?? ""}`,
    );
  }
  const refused = response.output.some(
    (o) => o.type === "message" && o.content.some((c) => c.type === "refusal"),
  );
  if (refused) throw new Error("OpenAI가 요청을 거절했습니다");

  const parsed = JSON.parse(response.output_text) as { items: AnalyzeResult[] };
  return parsed.items;
}
