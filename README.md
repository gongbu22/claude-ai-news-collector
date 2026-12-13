# AI 뉴스 수집기

해외 AI 뉴스를 RSS로 가져와 **한국어로 번역·요약**하고 **카테고리별로 자동 분류**해 보여주는 웹앱입니다.
마음에 드는 뉴스는 버튼 한 번으로 Notion 데이터베이스에 저장할 수 있습니다.

`Next.js 16` · `TypeScript` · `Tailwind CSS 4` · `Clerk` · `Neon Postgres` · `Drizzle ORM` · `OpenAI API` · `Notion API`

## 만든 이유

영어로 된 AI 뉴스는 양이 많고, 여러 매체가 같은 사건을 반복해서 다룹니다.
이 앱은 **한국어 요약으로 빠르게 훑고, 중복 없이 모아 보고, 필요한 것만 보관**하는 것을 목표로 합니다.

## 주요 기능

| 기능 | 설명 |
|---|---|
| 뉴스 가져오기 | TechCrunch AI · The Verge AI의 RSS를 병렬로 수집해, 지난 24시간의 새 기사 중 최신 5개를 처리 |
| 번역·요약 | 한국어 제목과 3~4문장 요약 생성 |
| 자동 분류 | 기존 카테고리를 우선 재사용하고, 맞는 것이 없을 때만 새로 생성 |
| 중복 제거 | 같은 URL은 제외하고, 같은 사건을 다룬 기사는 카드 하나로 합쳐 원문 링크를 모두 표시 |
| 대시보드 | 카드 목록, 카테고리 필터, 페이지 나누기, 카테고리 추가, 다크 모드 |
| Notion 저장 | "뉴스 저장" 클릭 → Notion 데이터베이스에 저장 → 버튼이 "저장됨"으로 변경 |
| 로그인 | Clerk 인증. 뉴스와 카테고리는 사용자별로 분리 |

## 동작 흐름

```mermaid
flowchart LR
    A[뉴스 가져오기] --> B[RSS 병렬 수집]
    B --> C[24시간 필터<br/>URL 중복 제거]
    C --> D[OpenAI<br/>번역·요약·분류·중복 판정]
    D --> E[출력 검증]
    E --> F[(Neon Postgres)]
    F --> G[카드 목록]
    G -->|뉴스 저장| H[Notion 데이터베이스]
```

## 설계에서 신경 쓴 점

**AI 출력을 그대로 믿지 않기**
- JSON Schema(structured outputs)로 응답 형식을 강제하고, 저장 전에 한 번 더 검증합니다.
- 입력한 기사가 빠짐없이 한 번씩 돌아왔는지 확인합니다.
- 중복 판정이 잘못된 ID를 가리키거나 순환하면 병합하지 않아, 기사가 사라지지 않습니다.
- 대소문자만 다른 카테고리가 새로 생기지 않도록 기존 이름과 비교합니다.

**부분 실패 처리**
- RSS 한 곳이 실패해도 나머지는 처리하고, 실패한 소스를 알려줍니다.
- OpenAI 호출이 실패하면 아무것도 저장하지 않아, 다시 누르면 같은 기사를 처음부터 처리합니다.
- Neon HTTP 드라이버는 트랜잭션이 없어, 원문 링크 저장에 실패하면 방금 넣은 기사를 삭제합니다.
- Notion 저장 후 DB 기록에 실패하면 방금 만든 페이지를 휴지통으로 보냅니다.

**사용자 데이터 분리**
- 사용자 ID는 서버의 세션에서만 얻고, 데이터를 읽고 쓸 때 소유자를 확인합니다.
- 로그인하지 않으면 홈의 로그인 화면 외에는 접근할 수 없습니다.

**Notion 연동 방식 변경**
- 처음에는 Notion MCP를 계획했으나, 서버에서 내부 통합 API 키로 호출하는 REST API 방식으로 구현했습니다.
- 정해진 속성에 값을 넣는 작업이라 AI 호출 없이 처리합니다.

## 데이터 모델

```mermaid
erDiagram
    categories ||--o{ articles : "분류"
    articles ||--o{ article_sources : "원문 링크"
    articles ||--o{ notion_saves : "Notion 저장 기록"
```

`article_sources`는 (사용자, URL)에 unique 제약을 두어 같은 기사가 두 번 저장되지 않습니다.

## 프로젝트 구조

```
src/
  proxy.ts          # 인증 보호
  app/              # 페이지와 Server Action
  components/       # 카드, 필터, 버튼
  db/               # Drizzle 스키마, Neon 연결
  lib/              # RSS 수집, OpenAI 분석, Notion 저장, 대시보드 조회
drizzle/            # DB 마이그레이션
```

## 실행 방법

Node.js 20.9 이상이 필요합니다.

```bash
npm install
npm run db:migrate
npm run dev
```

http://localhost:3000 에서 로그인한 뒤 `/dashboard`로 이동합니다.

### 환경 변수

프로젝트 루트의 `.env.local`에 설정합니다.

| 이름 | 용도 |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk 공개 키 |
| `CLERK_SECRET_KEY` | Clerk 비밀 키 |
| `DATABASE_URL` | Neon 연결 문자열 |
| `OPENAI_API_KEY` | OpenAI API 키 |
| `OPENAI_MODEL` | 번역·요약·분류에 쓸 모델명 |
| `NOTION_API_KEY` | Notion 내부 통합 API 키 |
| `NOTION_DATABASE_ID` | 저장할 Notion 데이터베이스 ID |

### Notion 데이터베이스 준비

아래 속성을 가진 데이터베이스를 만들고, 내부 통합에 연결합니다.

| 속성 이름 | 유형 |
|---|---|
| `이름` | 제목 |
| `텍스트` | 텍스트 |
| `출처` | URL |
| `카테고리` | 선택 |
| `날짜` | 날짜 |

## 앞으로 할 일

- [ ] 저장된 뉴스 화면
- [ ] 카테고리 이름 수정·삭제 화면
- [ ] 로그인 후 홈에서 대시보드로 바로 이동
- [ ] 자동화 테스트

## 문서

- [PRD](PRD.md) — 요구사항
- [UI 가이드](ui.md) — 화면 구성과 스타일
