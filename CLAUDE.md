# CLAUDE.md

이 파일은 Claude Code(claude.ai/code)가 이 저장소에서 작업할 때 따라야 할 지침입니다.

## 프로젝트 개요
해외 AI 뉴스를 RSS로 수집해 OpenAI 모델이 **한국어로 번역·요약**하고 **카테고리별로 자동 분류**해 카드로 보여주는 웹앱. 상세 요구사항은 `PRD.md`가 기준이며, 기능을 만들기 전에 해당 부분을 먼저 읽는다. 화면 구성과 스타일(색상·타이포그래피·컴포넌트·상태 화면)은 `ui.md`를 따르며, 화면이나 컴포넌트를 만들거나 고치기 전에 먼저 읽는다. UI 문구와 코드 주석은 한국어로 쓴다.

## 범위 (PRD §2)
- 수집은 **"뉴스 가져오기" 버튼 클릭 시에만** 실행한다. 스케줄러는 만들지 않는다.
- 뉴스 소스는 2개뿐이다. 추가 소스 기능은 만들지 않는다.
  - TechCrunch AI: `https://techcrunch.com/category/artificial-intelligence/feed/`
  - The Verge AI: `https://www.theverge.com/rss/ai-artificial-intelligence/index.xml`
- 기사 본문 크롤링은 하지 않는다. RSS의 제목·설명·링크·발행일만 사용한다.

## 기술 스택
Next.js 16 (App Router, TypeScript, Tailwind 4) · Clerk(`@clerk/nextjs`) · Neon Postgres + Drizzle ORM/drizzle-kit · `rss-parser` · OpenAI API(`openai`) · Notion REST API

Next.js 16은 학습 데이터와 API가 다를 수 있다. Next.js 코드를 쓰기 전에 `node_modules/next/dist/docs/`를 확인한다 (`AGENTS.md` 참고).

## 명령어
- `npm run dev` / `npm run build` / `npm run lint`
- 테스트 러너는 아직 없다.
- import alias: `@/*` → `src/*`
- `eslint`는 v10인데 `eslint-config-next`는 v9까지만 지원한다. `npm run lint`가 깨지면 이 불일치가 원인일 가능성이 높다.

## 구현 순서 (PRD §11)
1. Clerk 로그인 → 2. Neon + Drizzle 스키마/마이그레이션 → 3. RSS 수집 + 중복 제거 + OpenAI 번역·요약·분류 → 4. 카드 UI(원문보기) + 카테고리 필터 + 저장된 뉴스 화면 → 5. 카테고리 관리 → 6. Notion 저장("뉴스 저장" 버튼)

## 핵심 규칙

### 인증·데이터 (F1)
- 로그인하지 않은 사용자는 모든 페이지와 API(Server Action 포함)에 접근할 수 없다 (`src/proxy.ts`).
- 모든 데이터(뉴스, 카테고리)는 Clerk `userId`로 분리하고, 쿼리마다 `userId` 조건을 넣는다.

### 가져오기·저장 흐름 (F2, F7)
- "뉴스 가져오기"는 두 RSS를 **병렬 수집**(`Promise.allSettled`, 한 소스가 실패해도 나머지는 처리) → **지난 24시간** 기사만 → URL 중복 제거 → **새 기사 중 최신 5개**만 선택 → OpenAI로 번역·요약·분류 → 결과를 **`articles`/`article_sources`에 저장** → 카드로 표시한다. (`src/lib/rss.ts`, `src/lib/ai.ts`, `src/app/actions/news.ts`)
- **OpenAI 호출이 실패하면 아무것도 저장하지 않고 오류를 표시한다** (임시 값으로 저장하지 않는다). 다시 누르면 같은 기사를 처음부터 다시 처리한다. AI 호출은 DB 저장보다 먼저 끝낸다.
- 모델 출력은 저장 전에 검증한다: 입력 id가 빠짐없이 한 번씩 돌아왔는지, `duplicateOf`가 유효한지(잘못되거나 순환이면 병합하지 않음), 카테고리 이름이 기존 것과 대소문자만 다른지(`isNewCategory`를 그대로 믿지 않는다).
- 같은 사건으로 판정된 기사는 `articles` 하나로 합치고 `article_sources`만 늘린다.
- Neon HTTP 드라이버는 transaction이 없다. 기사 저장 후 소스 저장이 실패하면 방금 넣은 기사를 지운다.
- RSS 요청에는 User-Agent가 필요하다 (없으면 403).
- DB 저장은 가져오기 시점에 끝나므로 DB 저장용 버튼은 없다. 카드의 "뉴스 저장" 버튼은 Notion 저장이다 (F9).
- 로딩 상태와 오류 메시지를 표시하고, 새 기사가 없으면 "새 뉴스가 없습니다"를 안내한다.
- 원문 링크는 `target="_blank"` + `rel="noopener noreferrer"`로 연다.

### 중복 처리 (F5)
- **URL 중복:** 쿼리스트링·끝 슬래시를 제거한 정규화 URL 기준으로, DB에 이미 있는 기사와 한 번의 수집 안에서 겹치는 기사를 제외한다.
- **같은 사건 중복:** 모델이 `duplicateOf`로 판정하면 카드 하나로 합치고, 원문 링크는 소스별로 모두 표시한다.
- `article_sources`에 (userId, url) unique 제약을 둔다.

### 카테고리 (F4)
- 처음에는 카테고리가 없고, 모델이 제안한다. **기존 카테고리를 우선 재사용**하고, 맞는 것이 없을 때만 새로 제안한다. 새 카테고리는 목록에 자동 추가한다.
- 사용자는 추가/이름 수정/삭제를 할 수 있다. 삭제하면 소속 뉴스의 `categoryId`는 null("미분류")이 된다.

### OpenAI API (§7.1)
- SDK는 `openai`, Responses API를 쓴다. 모델명은 코드에 박지 않고 환경 변수 `OPENAI_MODEL`로 받는다 (모델은 사용자가 정해 `.env.local`에 넣는다).
- 새 기사 묶음(최대 5개)과 기존 카테고리 목록을 **한 번의 호출**로 전달한다. 구현은 `src/lib/ai.ts`의 `analyzeArticles`이며 DB·Clerk는 모른다.
- 출력은 structured outputs(`text.format`, `type: "json_schema"`, `strict: true`)로 강제한다. 필드: `id`, `titleKo`, `summaryKo`(3~4문장), `category`, `isNewCategory`, `duplicateOf`.
- 결과를 쓰기 전에 응답 `status`가 `completed`인지, 거절(refusal)·`incomplete_details`가 없는지 확인한다.
- 고유명사(회사·제품·모델명)는 원어를 유지해도 된다.

### Notion (F9, §7.2)
- Notion **REST API를 `fetch`로 직접 호출**한다 (SDK와 OpenAI 원격 MCP는 쓰지 않는다). `NOTION_API_KEY`로 인증하고, 데이터베이스는 해당 통합에 연결(공유)돼 있어야 한다. 구현은 `src/lib/notion.ts`(DB·Clerk는 모른다)와 `src/app/actions/notion.ts`다.
- `NOTION_DATABASE_ID` 데이터베이스에 항목을 만든다. 속성은 `이름`(title, 한국어 제목), `텍스트`(요약), `출처`(url, 첫 번째 원문 링크), `카테고리`(select, 미분류면 생략), `날짜`(발행일)이며, 본문에는 요약과 모든 원문 링크를 넣는다. 속성 이름을 바꾸면 저장이 실패한다.
- 카드 버튼은 "뉴스 저장" → "저장 중…" → "✓ 저장됨"(`disabled`)으로 바뀌고 Notion 페이지 링크를 함께 표시한다. `notion_saves`에 기록하며, 이미 기록이 있으면 페이지를 새로 만들지 않는다. 기록에 실패하면 방금 만든 페이지를 휴지통으로 보낸다.

## 데이터 모델 (PRD §8)
- `categories`: id, userId, name, createdAt — unique(userId, name)
- `articles`: id, userId, titleKo, summaryKo, originalTitle, categoryId(nullable), publishedAt, savedAt
- `article_sources`: id, userId, articleId, source, url, author(nullable) — unique(userId, url)
- `notion_saves`: id, articleId, notionPageUrl, savedAt
- 한 뉴스(article)는 여러 원문 링크(article_sources)를 가질 수 있다.

## 파일 구조 (예정, PRD §9)
`src/proxy.ts`, `drizzle.config.ts`, `src/db/{schema,index}.ts`, `src/lib/{rss,ai,notion}.ts`, `src/app/{page,saved/page,categories/page}.tsx`, `src/app/actions/*.ts`, `src/components/{NewsCard,SaveNewsButton,CategoryFilter}.tsx`

## 환경 변수
`.env.local`에 둔다 (커밋 금지): `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `NOTION_API_KEY`, `NOTION_DATABASE_ID`
