# PRD — AI 뉴스 수집기 (AI News Collector)

## 1. 개요
해외 AI 뉴스를 RSS로 필요할 때마다 가져와 Claude AI가 **한국어로 번역·요약**하고 **카테고리별로 자동 분류**하여 카드 형태로 보여주는 웹 애플리케이션.
사용자는 마음에 드는 뉴스를 데이터베이스에 저장하거나 Notion에 저장할 수 있고, 원문 기사로 바로 이동할 수 있다.

## 2. 목표
- 영어 AI 뉴스를 한국어 요약으로 빠르게 훑어볼 수 있게 한다.
- 뉴스를 카테고리별로 정리해 원하는 주제만 골라 볼 수 있게 한다.
- 같은 뉴스가 여러 번 보이지 않도록 중복을 처리한다.
- 중요한 뉴스는 DB와 Notion에 보관할 수 있게 한다.

### 범위 밖 (이번 버전에서 하지 않음)
- 자동 주기 수집(스케줄러) — 수집은 버튼 클릭 시에만 실행
- 지정된 2개 외 뉴스 소스 추가 기능
- 기사 본문 전체 크롤링 (RSS에 포함된 제목·설명만 사용)

## 3. 뉴스 소스
| 소스 | RSS URL |
|---|---|
| TechCrunch AI | https://techcrunch.com/category/artificial-intelligence/feed/ |
| The Verge AI | https://www.theverge.com/rss/ai-artificial-intelligence/index.xml |

## 4. 사용자 흐름
1. 앱 접속 → **로그인** (미로그인 시 로그인 페이지로 이동)
2. 메인 화면: 카테고리 필터 + 뉴스 카드 목록 + **"뉴스 가져오기"** 버튼
3. "뉴스 가져오기" 클릭 → 지난 24시간의 RSS 수집 → URL 중복 제거 → 새 기사를 `articles`에 **바로 저장** → 카드로 표시
   - 현재 단계: Claude 연동 전이라 한국어 제목·요약 자리에 원문 제목과 RSS 설명을 임시로 넣고 카테고리는 "미분류"로 둔다.
   - Claude 연동 후: 번역·요약·분류·같은 사건 중복 판정이 이 단계에 추가되어 임시 값을 대체한다.
4. 카드의 **"저장하기"** 클릭 → (이 흐름은 "가져오기 시 즉시 저장"으로 바뀌어 재검토 필요. 아래 F7 참고)
5. 카드의 **"원문보기"** 클릭 → 원문 기사를 새 탭에서 열기
6. 카드의 **"Notion 저장"** 클릭 → Notion에 해당 뉴스 페이지 생성
7. 카테고리 선택 → 해당 카테고리 뉴스만 표시 ("전체" 선택 가능)
8. **저장된 뉴스** 화면에서 DB에 저장된 뉴스를 카테고리별로 다시 볼 수 있음
9. **카테고리 관리** 화면에서 카테고리 추가 / 수정 / 삭제

## 5. 기능 요구사항

### F1. 로그인
- Clerk로 로그인/회원가입/로그아웃
- 로그인하지 않은 사용자는 모든 페이지와 API에 접근 불가
- 데이터(뉴스, 카테고리)는 사용자별로 분리

### F2. 뉴스 가져오기
- 버튼 클릭 시 두 RSS 피드를 병렬로 수집하고, **발행일이 지난 24시간 이내인 기사만** 대상으로 한다 (발행일이 없는 기사는 제외)
- 한 소스가 실패해도 나머지 소스는 처리하고, 실패한 소스 이름을 알린다. 두 소스가 모두 실패하면 오류로 처리한다
- 각 기사에서 제목, 링크, 설명, 발행일, 작성자 추출
- 중복 제거(F5) 후 새 기사만 `articles` / `article_sources`에 저장한다 (가져오기 시점에 DB에 저장)
- 현재 단계(Claude 연동 전): `titleKo`에는 원문 제목, `summaryKo`에는 RSS 설명(HTML 제거, 최대 500자)을 임시로 저장하고 `categoryId`는 null
- Claude 연동 후: 새 기사만 Claude에 전달해 번역·요약·분류 결과로 임시 값을 대체한다
- 처리 중에는 로딩 상태 표시, 실패 시 오류 메시지 표시
- 새 기사가 없으면 "새 뉴스가 없습니다" 안내

### F3. 번역·요약 (Claude)
- 기사마다 한국어 제목과 3~4문장 한국어 요약 생성
- 고유명사(회사·제품·모델명)는 원어 유지 가능

### F4. 카테고리 (Claude 제안 + 사용자 관리)
- 처음에는 카테고리가 없으며, Claude가 기사 내용을 보고 카테고리를 **제안**해 분류한다
- 기존 카테고리가 있으면 우선 재사용하고, 어떤 카테고리에도 맞지 않을 때만 새 카테고리를 제안한다 (카테고리가 무분별하게 늘어나지 않도록)
- 새로 제안된 카테고리는 카테고리 목록에 자동 추가
- 사용자는 카테고리를 언제든 추가 / 이름 수정 / 삭제할 수 있다
- 카테고리 삭제 시 소속 뉴스는 "미분류"로 이동
- 카테고리 필터로 해당 카테고리 뉴스만 볼 수 있다

### F5. 중복 처리
- **URL 중복:** 정규화한 URL(쿼리스트링·끝 슬래시 제거) 기준으로, 이미 DB에 저장된 기사와 한 번의 수집 안에서 겹치는 기사를 제외
- **같은 사건 중복:** TechCrunch와 The Verge가 같은 뉴스를 다룬 경우 Claude가 같은 사건으로 판단해 하나의 카드로 합치고, 원문 링크는 소스별로 모두 표시 (예: "원문보기: TechCrunch / The Verge")
- DB에는 (사용자, URL) unique 제약을 두어 같은 기사가 두 번 저장되지 않도록 함

### F6. 뉴스 카드
카드에 표시되는 정보:
- 한국어 제목, 한국어 요약
- 카테고리 배지
- 출처(소스명), 발행일
- 버튼: **저장하기**, **원문보기**, **Notion 저장**

### F7. 저장하기 (DB)
- ⚠️ 가져오기(F2)가 이미 DB에 저장하므로 "저장하기" 버튼의 역할(예: 북마크·저장 목록 구분)은 카드 UI 단계에서 다시 정한다. 아래는 기존 요구사항이다.
- "저장하기" 클릭 시 해당 뉴스를 Neon DB 하나에 저장
- 저장 완료 후 버튼을 "저장됨"으로 바꿔 다시 저장하지 못하게 함
- 선택 사항: "전체 저장" 버튼

### F8. 원문보기
- 원문 기사 URL을 새 탭(`target="_blank"`, `rel="noopener noreferrer"`)으로 열기

### F9. Notion 저장
- "Notion 저장" 클릭 시 지정한 노션 부모 페이지 아래에 페이지 생성
- 페이지 내용: 한국어 제목, 요약, 카테고리, 원문 링크, 발행일
- 저장 완료 시 카드에 "Notion 저장됨" 표시 및 노션 페이지 링크 제공

## 6. 기술 스택
| 영역 | 선택 |
|---|---|
| 프레임워크 | Next.js (App Router, TypeScript, Tailwind CSS) |
| 인증 | Clerk (`@clerk/nextjs`) |
| 데이터베이스 | Neon (Postgres) + Drizzle ORM / drizzle-kit |
| RSS 파싱 | `rss-parser` |
| 번역·요약·분류 | Claude API (`@anthropic-ai/sdk`) |
| Notion 저장 | Notion MCP 서버 |

## 7. 외부 연동 상세

### 7.1 Claude API
- 모델: **Claude Sonnet 5.5** (`claude-sonnet-5-5`)
  - 번역·요약·분류 작업에 충분한 성능, Opus보다 저렴 (입력 $2 / 출력 $10 per 1M 토큰)
  - `output_config.effort: "low"`로 비용·속도 최적화
  - 거절(refusal) 대비 서버측 fallback 사용 (`fallbacks: "default"`)
- 호출 방식: 수집된 새 기사 묶음 + 기존 카테고리 목록을 한 번에 전달
- 출력 형식: **structured outputs** (`output_config.format`, JSON schema)로 강제

```json
[
  {
    "id": "기사 임시 ID",
    "titleKo": "한국어 제목",
    "summaryKo": "한국어 요약 (3~4문장)",
    "category": "카테고리 이름",
    "isNewCategory": true,
    "duplicateOf": "같은 사건 기사의 ID 또는 null"
  }
]
```
- 응답의 `stop_reason`을 확인한 뒤 결과 사용

### 7.2 Notion MCP
- Claude API의 MCP connector로 Notion 호스팅 MCP 서버(`https://mcp.notion.com/mcp`) 연결
  - `mcp_servers: [{ type: "url", url, name: "notion", authorization_token }]`
  - `tools: [{ type: "mcp_toolset", mcp_server_name: "notion" }]`
  - beta 헤더 `mcp-client-2025-11-20`
- Claude가 Notion MCP의 페이지 생성 도구를 호출해 지정된 부모 페이지 아래에 뉴스 페이지 생성
- 노션 OAuth 토큰과 부모 페이지 ID는 환경 변수로 관리 (개인 사용 기준)

## 8. 데이터 모델 (Drizzle)
| 테이블 | 컬럼 |
|---|---|
| `categories` | id, userId, name, createdAt — unique(userId, name) |
| `articles` | id, userId, titleKo, summaryKo, originalTitle, categoryId (nullable = 미분류), publishedAt, savedAt |
| `article_sources` | id, userId, articleId, source (TechCrunch / The Verge), url, author (nullable, 원문 작성자) — unique(userId, url) |
| `notion_saves` | id, articleId, notionPageUrl, savedAt |

- 한 뉴스(article)는 여러 원문 링크(article_sources)를 가질 수 있음 (같은 사건 중복 병합)

## 9. 화면 / 파일 구조 (예정)
```
middleware.ts                    # Clerk 인증 보호
drizzle.config.ts
src/
  db/schema.ts, db/index.ts      # Drizzle 스키마, Neon 연결
  lib/rss.ts                     # RSS 수집, URL 정규화
  lib/claude.ts                  # 번역·요약·분류·중복 판정
  lib/notion.ts                  # Notion MCP 저장
  app/page.tsx                   # 메인: 뉴스 가져오기 + 카드 + 필터
  app/saved/page.tsx             # 저장된 뉴스
  app/categories/page.tsx        # 카테고리 관리
  app/actions/*.ts               # fetchNews, saveArticle, 카테고리 CRUD, saveToNotion
  components/NewsCard.tsx        # 저장하기 / 원문보기 / Notion 저장
  components/CategoryFilter.tsx
```

## 10. 환경 변수
| 이름 | 용도 |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk 공개 키 |
| `CLERK_SECRET_KEY` | Clerk 비밀 키 |
| `DATABASE_URL` | Neon 연결 문자열 |
| `ANTHROPIC_API_KEY` | Claude API 키 |
| `NOTION_MCP_TOKEN` | Notion MCP OAuth 토큰 |
| `NOTION_PARENT_PAGE_ID` | 뉴스를 저장할 노션 부모 페이지 ID |

## 11. 구현 순서
1. Next.js 프로젝트 생성 + Clerk 로그인
2. Neon + Drizzle 스키마 / 마이그레이션
3. RSS 수집 + 중복 제거 + Claude 번역·요약·카테고리 제안
4. 카드 UI (저장하기 / 원문보기) + 카테고리 필터 + 저장된 뉴스 화면
5. 카테고리 관리 (추가·수정·삭제)
6. Notion MCP 저장

## 12. 완료 기준 (검증)
- [ ] 로그인하지 않으면 앱에 접근할 수 없다
- [ ] "뉴스 가져오기" 클릭 시 한국어 제목·요약 카드가 표시된다
- [ ] Claude가 제안한 카테고리로 뉴스가 분류되고, 새 카테고리가 목록에 추가된다
- [ ] 같은 사건을 다룬 두 사이트 기사가 카드 하나로 합쳐진다
- [ ] 다시 가져와도 이미 저장된 기사는 중복으로 나오지 않는다
- [ ] "저장하기" 클릭 시 DB에 저장되고 저장된 뉴스 화면에 나타난다
- [ ] "원문보기" 클릭 시 원문 기사가 새 탭에서 열린다
- [ ] 카테고리 필터로 해당 카테고리 뉴스만 볼 수 있다
- [ ] 카테고리 추가·수정·삭제가 동작하고, 삭제 시 뉴스는 "미분류"로 이동한다
- [ ] "Notion 저장" 클릭 시 노션 부모 페이지 아래에 새 페이지가 생성된다
