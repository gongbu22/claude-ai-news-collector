# UI 가이드 — AI 뉴스 수집기

이 문서는 **AI 뉴스 수집기**의 화면 구성과 스타일 규칙을 정한다. 기능 요구사항은 `PRD.md`를 따르고, 이 문서는 "어떻게 보일지"만 다룬다.
스타일은 **Tailwind CSS 4** 유틸리티 클래스로만 작성한다. 별도 CSS 파일이나 인라인 `style`은 쓰지 않는다 (`globals.css`의 테마 변수만 예외).

---

## 1. 디자인 원칙

1. **읽기가 먼저다.** 이 앱의 핵심은 한국어 제목과 요약을 읽는 것이다. 장식보다 여백, 글자 크기, 줄 간격을 우선한다.
2. **차분한 무채색 + 강조색 하나.** 기본은 `zinc` 계열 회색이고, 강조색은 `indigo` 하나만 쓴다. 상태 색(성공·오류)은 상태를 알릴 때만 쓴다.
3. **일관된 모양.** 버튼과 칩은 `rounded-full`, 카드와 패널은 `rounded-2xl`로 통일한다.
4. **다크 모드 지원.** 모든 색 클래스에는 `dark:` 짝을 함께 쓴다 (시스템 설정을 따름, `prefers-color-scheme`).
5. **모바일부터.** 기본 스타일은 모바일 기준으로 쓰고 `sm:` / `lg:`로 넓혀 간다.

---

## 2. 디자인 토큰

### 2.1 색상

| 용도 | 라이트 | 다크 |
|---|---|---|
| 페이지 배경 | `bg-zinc-50` | `dark:bg-zinc-950` |
| 카드·패널 배경 | `bg-white` | `dark:bg-zinc-900` |
| 테두리 | `border-zinc-200` | `dark:border-zinc-800` |
| 본문 텍스트 | `text-zinc-900` | `dark:text-zinc-100` |
| 보조 텍스트 (요약) | `text-zinc-600` | `dark:text-zinc-400` |
| 메타 텍스트 (출처·날짜) | `text-zinc-500` | `dark:text-zinc-500` |
| 강조 (주 버튼, 선택된 칩) | `bg-indigo-600` / `text-white` | `dark:bg-indigo-500` |
| 강조 텍스트·링크 | `text-indigo-600` | `dark:text-indigo-400` |
| 성공 (저장됨, Notion 저장됨) | `text-emerald-600` | `dark:text-emerald-400` |
| 오류 | `text-red-600` / `bg-red-50` | `dark:text-red-400` / `dark:bg-red-950/40` |

### 2.2 타이포그래피

본문은 한국어가 대부분이므로 줄 간격을 넉넉히 두고, 한 줄 길이가 너무 길어지지 않게 한다.

| 요소 | 클래스 |
|---|---|
| 앱 이름 (헤더) | `text-lg font-semibold tracking-tight` |
| 페이지 제목 | `text-2xl font-bold tracking-tight` |
| 카드 제목 | `text-lg font-semibold leading-snug` |
| 카드 요약 | `text-[15px] leading-relaxed` |
| 메타 정보·배지 | `text-xs` 또는 `text-sm` |
| 버튼 | `text-sm font-medium` |

- 한국어 줄바꿈이 단어 중간에서 끊기지 않도록 본문 영역에 `break-keep`을 쓴다.
- 글꼴은 `layout.tsx`의 Geist(`font-sans`)를 쓰고, 한글은 시스템 글꼴로 대체된다. `globals.css`의 `body { font-family: Arial ... }`은 Geist를 덮어쓰므로 UI 작업 시 제거한다.

### 2.3 간격·모양·그림자

| 항목 | 값 |
|---|---|
| 콘텐츠 최대 너비 | `max-w-6xl mx-auto` |
| 페이지 좌우 여백 | `px-4 sm:px-6` |
| 섹션 사이 간격 | `gap-6` ~ `gap-8` |
| 카드 내부 여백 | `p-5` |
| 카드 사이 간격 | `gap-4 sm:gap-5` |
| 카드·패널 모서리 | `rounded-2xl` |
| 버튼·칩 모서리 | `rounded-full` |
| 그림자 | 기본 `shadow-sm`, 카드 hover 시 `hover:shadow-md` |
| 전환 효과 | `transition` (색·그림자만, 과한 애니메이션 금지) |

---

## 3. 레이아웃

### 3.1 공통 헤더

모든 화면 상단에 고정한다.

```
┌──────────────────────────────────────────────────────────────┐
│ AI 뉴스 수집기     대시보드  저장된 뉴스  카테고리 관리    (프로필) │
└──────────────────────────────────────────────────────────────┘
```

```tsx
<header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
  <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
    <Link href="/" className="text-lg font-semibold tracking-tight">AI 뉴스 수집기</Link>
    <nav className="flex items-center gap-1 text-sm">
      {/* 현재 페이지: text-zinc-900 dark:text-zinc-100 font-medium / 나머지: text-zinc-500 hover:text-zinc-900 */}
      <Link className="rounded-full px-3 py-1.5 ...">대시보드</Link>
      <Link className="rounded-full px-3 py-1.5 ...">저장된 뉴스</Link>
      <Link className="rounded-full px-3 py-1.5 ...">카테고리 관리</Link>
      <UserButton />
    </nav>
  </div>
</header>
```

- 모바일(`sm` 미만)에서는 메뉴 글자를 줄이거나 가로 스크롤(`overflow-x-auto`)로 처리한다. 햄버거 메뉴는 만들지 않는다.

### 3.2 메인 화면 — 대시보드 (`src/app/page.tsx`)

위에서 아래 순서로 **페이지 머리글 → 카테고리 바 → 뉴스 카드 목록**을 둔다.

```
┌──────────────────────────────────────────────────────────────┐
│ 오늘의 AI 뉴스                                 [ 뉴스 가져오기 ] │
│ TechCrunch · The Verge의 AI 뉴스를 한국어로 요약합니다          │
├──────────────────────────────────────────────────────────────┤
│ (전체 12) (모델 출시 4) (투자 3) (정책 2) (미분류 3) (+ 카테고리 추가) │
├──────────────────────────────────────────────────────────────┤
│ ┌────────────┐ ┌────────────┐ ┌────────────┐                   │
│ │  뉴스 카드  │ │  뉴스 카드  │ │  뉴스 카드  │                   │
│ └────────────┘ └────────────┘ └────────────┘                   │
└──────────────────────────────────────────────────────────────┘
```

```tsx
<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
  {/* 페이지 머리글 */}
  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="text-2xl font-bold tracking-tight">오늘의 AI 뉴스</h1>
      <p className="mt-1 text-sm text-zinc-500">TechCrunch · The Verge의 AI 뉴스를 한국어로 요약합니다</p>
    </div>
    <FetchButton />
  </div>

  <CategoryFilter />   {/* 3.3 */}
  <NewsGrid />         {/* 3.4 */}
</main>
```

### 3.3 카테고리 바 (`src/components/CategoryFilter.tsx`)

뉴스 카드 목록 **바로 위**에 한 줄로 놓는다. 순서는 **전체 → 카테고리들 → 미분류 → 카테고리 추가 버튼**이며, 추가 버튼은 항상 맨 끝에 온다.

- 각 칩에는 해당 카테고리의 뉴스 개수를 함께 표시한다.
- "미분류"는 `categoryId`가 null인 뉴스가 있을 때만 표시한다.
- 칩이 많으면 줄바꿈(`flex-wrap`)한다. 가로 스크롤은 쓰지 않는다 (추가 버튼이 가려지지 않게).
- 선택 상태는 `aria-pressed`로도 알린다.

```tsx
<div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="카테고리 필터">
  {/* 선택된 칩 */}
  <button aria-pressed="true"
    className="rounded-full bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white dark:bg-indigo-500">
    전체 <span className="ml-1 opacity-80">12</span>
  </button>

  {/* 선택되지 않은 칩 */}
  <button aria-pressed="false"
    className="rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-sm font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800">
    모델 출시 <span className="ml-1 text-zinc-400">4</span>
  </button>

  {/* 카테고리 추가 버튼 — 항상 맨 끝, 점선 테두리로 일반 칩과 구분 */}
  <button
    className="rounded-full border border-dashed border-zinc-300 px-3.5 py-1.5 text-sm font-medium text-zinc-500 transition hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-indigo-500 dark:hover:text-indigo-400">
    + 카테고리 추가
  </button>
</div>
```

**카테고리 추가 동작:** 버튼을 누르면 그 자리에서 입력 칩으로 바뀐다 (모달을 띄우지 않는다).

```tsx
<form className="flex items-center gap-1 rounded-full border border-indigo-400 bg-white py-0.5 pl-3.5 pr-1 dark:bg-zinc-900">
  <input autoFocus placeholder="카테고리 이름" maxLength={20}
    className="w-28 bg-transparent text-sm outline-none placeholder:text-zinc-400" />
  <button type="submit" className="rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white">추가</button>
</form>
```

- `Enter`로 추가, `Esc` 또는 바깥 클릭으로 취소한다.
- 빈 이름이나 이미 있는 이름이면 입력 칩 아래에 `text-xs text-red-600`으로 "이미 있는 카테고리입니다" 등을 표시한다.
- 이름 수정·삭제는 대시보드가 아니라 **카테고리 관리** 화면에서 한다.

### 3.4 뉴스 카드 목록

```tsx
<ul className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
  <li><NewsCard /></li>
</ul>
```

- 모바일 1열, 태블릿 2열, 데스크톱 3열.
- 정렬은 발행일 최신순.

---

## 4. 뉴스 카드 (`src/components/NewsCard.tsx`)

```
┌──────────────────────────────────┐
│ [모델 출시]                [새 카테고리] │  ← 카테고리 배지
│                                  │
│ OpenAI, 새 추론 모델 공개          │  ← 한국어 제목
│ 요약 문장 1. 요약 문장 2.          │  ← 한국어 요약 (3~4문장)
│ 요약 문장 3.                       │
│                                  │
│ TechCrunch · The Verge · 12월 7일  │  ← 출처 · 발행일
│ ──────────────────────────────── │
│ [저장하기] [Notion 저장]   원문보기 ↗ │  ← 액션
└──────────────────────────────────┘
```

```tsx
<article className="flex h-full flex-col rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
  {/* 카테고리 배지 */}
  <div className="flex items-center gap-2">
    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
      모델 출시
    </span>
    {/* Claude가 새로 만든 카테고리일 때만 */}
    <span className="text-xs text-zinc-400">새 카테고리</span>
  </div>

  {/* 제목·요약 */}
  <h2 className="mt-3 text-lg font-semibold leading-snug text-zinc-900 break-keep dark:text-zinc-100">
    OpenAI, 새 추론 모델 공개
  </h2>
  <p className="mt-2 flex-1 text-[15px] leading-relaxed text-zinc-600 break-keep dark:text-zinc-400">
    요약 …
  </p>

  {/* 출처·발행일 */}
  <p className="mt-4 text-xs text-zinc-500">
    TechCrunch · The Verge · <time dateTime="2026-12-07">12월 7일</time>
  </p>

  {/* 액션 */}
  <div className="mt-4 flex items-center gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
    <SaveButton />
    <NotionButton />
    <OriginalLinks />   {/* ml-auto로 오른쪽 정렬 */}
  </div>
</article>
```

### 4.1 카드 규칙

- 카드 높이는 같은 줄에서 맞춘다 (`h-full` + 요약에 `flex-1`). 요약이 짧아도 액션 영역이 바닥에 붙는다.
- 요약은 자르지 않고 전부 보여준다 (3~4문장이라 길지 않음).
- 발행일은 `12월 7일` 형식, 올해가 아니면 `2025년 12월 7일`. 상대 시간("3시간 전")은 쓰지 않는다.
- 카테고리가 null이면 배지에 "미분류"를 `bg-zinc-100 text-zinc-600`으로 표시한다.

### 4.2 원문보기 (소스가 여러 개인 경우)

같은 사건으로 합쳐진 카드는 소스별 링크를 모두 보여준다.

```tsx
<div className="ml-auto flex items-center gap-1 text-sm">
  <span className="text-zinc-400">원문</span>
  <a href={url} target="_blank" rel="noopener noreferrer"
    className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">TechCrunch ↗</a>
  <span className="text-zinc-300">/</span>
  <a href={url} target="_blank" rel="noopener noreferrer" className="...">The Verge ↗</a>
</div>
```

소스가 하나면 `원문보기 ↗` 링크 하나만 둔다. 모든 원문 링크는 `target="_blank"` + `rel="noopener noreferrer"`.

### 4.3 버튼 상태

| 버튼 | 기본 | 진행 중 | 완료 |
|---|---|---|---|
| 저장하기 | 보조 버튼 | `저장 중…` + `disabled` | `✓ 저장됨` (emerald, `disabled`) |
| Notion 저장 | 보조 버튼 | `Notion 저장 중…` + `disabled` | `✓ Notion 저장됨` + 페이지 열기 링크 |

- "저장됨"이 된 버튼은 다시 누를 수 없다 (재저장 방지).
- 실패하면 버튼은 원래 상태로 돌아오고, 카드 액션 영역 아래에 `text-xs text-red-600`으로 짧은 오류를 표시한다.

---

## 5. 버튼 스타일

| 종류 | 용도 | 클래스 |
|---|---|---|
| 주 버튼 | 뉴스 가져오기 (화면당 하나) | `rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400` |
| 보조 버튼 | 저장하기, Notion 저장 | `rounded-full border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800` |
| 완료 버튼 | 저장됨 | `rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400` |
| 텍스트 링크 | 원문보기 | `text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400` |
| 위험 버튼 | 카테고리 삭제 | `rounded-full px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40` |

- 모든 버튼에 포커스 표시를 둔다: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500`.
- 아이콘만 있는 버튼은 만들지 않는다. 글자를 함께 쓴다.

---

## 6. 상태 화면

### 6.1 로딩 (뉴스 가져오기 중)

- "뉴스 가져오기" 버튼: `disabled` + 스피너 + `가져오는 중…`.
- 카드 목록 자리에 스켈레톤 카드 6개를 표시하고, 위에 `text-sm text-zinc-500`으로 "뉴스를 수집하고 한국어로 요약하고 있어요. 잠시만 기다려 주세요."를 띄운다 (Claude 호출이 수십 초 걸릴 수 있으므로).

```tsx
<div className="animate-pulse rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
  <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
  <div className="mt-4 h-5 w-4/5 rounded bg-zinc-200 dark:bg-zinc-800" />
  <div className="mt-3 space-y-2">
    <div className="h-3.5 rounded bg-zinc-100 dark:bg-zinc-800" />
    <div className="h-3.5 rounded bg-zinc-100 dark:bg-zinc-800" />
    <div className="h-3.5 w-2/3 rounded bg-zinc-100 dark:bg-zinc-800" />
  </div>
</div>
```

### 6.2 빈 상태

카드 목록 자리에 가운데 정렬 패널을 둔다.

```tsx
<div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-300 px-6 py-16 text-center dark:border-zinc-700">
  <p className="text-base font-medium text-zinc-700 dark:text-zinc-300">새 뉴스가 없습니다</p>
  <p className="mt-1 text-sm text-zinc-500">이미 가져온 기사를 제외했어요. 나중에 다시 시도해 보세요.</p>
</div>
```

| 상황 | 문구 |
|---|---|
| 첫 방문, 아직 가져오지 않음 | "뉴스 가져오기를 눌러 최신 AI 뉴스를 받아 보세요" |
| 가져왔지만 새 기사 없음 | "새 뉴스가 없습니다" |
| 선택한 카테고리에 뉴스 없음 | "이 카테고리에 해당하는 뉴스가 없습니다" |
| 저장된 뉴스 없음 | "아직 저장한 뉴스가 없습니다" |

### 6.3 오류

카테고리 바 위에 배너로 표시한다. 기존 카드는 지우지 않는다.

```tsx
<div role="alert" className="flex items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
  <p>뉴스를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
  <button className="shrink-0 font-medium underline">다시 시도</button>
</div>
```

- 한 소스만 실패하면 나머지 결과는 보여주고, 배너에 "The Verge 뉴스를 가져오지 못했습니다"처럼 어느 소스인지 알린다.
- 기술적인 오류 메시지(스택, 상태 코드)는 화면에 보여주지 않는다.

---

## 7. 다른 화면

### 7.1 저장된 뉴스 (`src/app/saved/page.tsx`)

- 대시보드와 같은 레이아웃: 제목 "저장된 뉴스" → 카테고리 바 → 카드 그리드.
- "뉴스 가져오기" 버튼은 없다. 카테고리 바의 "+ 카테고리 추가"는 그대로 둔다.
- 카드의 저장 버튼은 항상 "저장됨"으로 표시된다.

### 7.2 카테고리 관리 (`src/app/categories/page.tsx`)

- 폭이 좁은 단일 열(`max-w-2xl`)로, 카드 그리드 대신 목록을 쓴다.
- 맨 위에 추가 입력창 + "추가" 주 버튼, 그 아래 카테고리 목록.

```tsx
<ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
  <li className="flex items-center justify-between gap-4 px-5 py-3.5">
    <div>
      <p className="font-medium">모델 출시</p>
      <p className="text-xs text-zinc-500">뉴스 4개</p>
    </div>
    <div className="flex gap-1">
      <button className="...보조 버튼">이름 수정</button>
      <button className="...위험 버튼">삭제</button>
    </div>
  </li>
</ul>
```

- 이름 수정은 그 줄에서 바로 입력창으로 바꾼다.
- 삭제 전에 확인을 받는다: "‘모델 출시’를 삭제할까요? 이 카테고리의 뉴스 4개는 ‘미분류’로 바뀝니다."

---

## 8. 접근성 체크리스트

- [ ] 텍스트 대비 4.5:1 이상 (라이트 모드에서 읽어야 하는 글자는 `zinc-500` 이상, `zinc-400`은 개수·구분자·placeholder 같은 보조 표시에만)
- [ ] 모든 버튼과 링크는 키보드로 이동·실행할 수 있고 포커스가 보인다
- [ ] 카테고리 칩에 `aria-pressed`, 오류 배너에 `role="alert"`
- [ ] 로딩 중 영역에 `aria-busy="true"`
- [ ] 새 탭으로 열리는 링크는 ↗ 표시로 알린다
- [ ] `<html lang="ko">` 유지
