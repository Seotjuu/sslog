# LLM_README — SSLOG 개발 아키텍처 · 기획 요약

> 이 문서는 **다른 LLM/에이전트가 이 저장소를 빠르게 이해하고 안전하게 수정**할 수 있도록 쓴 안내서입니다.
> 사람용 소개는 `README.md`, Next.js 버전 주의사항은 `AGENTS.md`를 함께 보세요.
> 사용자 대상 문구·주석은 모두 **한국어**입니다. 새 코드도 같은 톤(존댓말, "~해요")을 유지하세요.

---

## 1. 서비스 기획

**SSLOG(쓸로그)** — "부끄럽지만 가족같은 친구들의 쓸데없는 블로그". 친구·가족 단위의 **비공개 그룹 블로그**입니다.
운영 주소: https://sslog.vercel.app

| 영역 | 기능 |
|---|---|
| 로그인 | 카카오 OAuth만 지원. 처음 로그인하면 카카오 닉네임·사진이 표시 이름·사진이 됨(사용자가 직접 바꾸면 이후 덮어쓰지 않음) |
| 그룹 | 그룹 만들기 / 6자리 초대코드로 참여 / **초대 링크(`/invite/<코드>`)로 코드 입력 없이 참여** / 비공개 그룹은 그룹장 승인 필요 |
| 권한 | `LEADER`(그룹장) · `MEMBER`(멤버). `WRITER`는 예전 역할로 지금은 멤버와 같게 취급 |
| 계획(Plan) | 날짜·시간·장소·참여자·공지·공통 준비물(참여자별 체크)·개인 준비물·메모·당일 알림 시각(알림 발송은 아직 미구현) |
| 히스토리 / 추억 | 계획에 남기는 히스토리(`planId` 있음)와 계획 없이 올리는 추억(`planId` 없음). 사진·영상 최대 10개, 영상 1분 이하. 그룹당 3개까지 상단 고정 |
| 홈 | 달력, 가장 가까운 계획 1개 크게 + 다음 계획 2개 + "계획 전체 보기"(`/g/[id]/plans`), 최근 추억 |
| 프로필 | 이름 변경 / 카카오 프로필로 되돌리기, 테마(10종 + 자동), 알림 안내, 로그아웃, 탈퇴 |

### 주요 정책
- **그룹장 위임 없이 나가기/탈퇴 불가**(멤버가 2명 이상일 때). 혼자 남은 그룹은 나가거나 탈퇴하면 그룹째 삭제.
- 탈퇴하면 글은 남고 작성자는 `null` → 화면에 "탈퇴한 멤버". 사진·영상 삭제는 선택.
- 계획 수정: 참여자 또는 그룹장. 계획 삭제: 만든 사람 또는 그룹장. 히스토리 수정·삭제: 올린 사람.
- 미디어는 **그룹 멤버만** 볼 수 있음(`/api/media/[id]`에서 멤버 확인 후 전달).
- 초대코드는 만료·재발급 없음. 헷갈리는 글자(0 O 1 I L) 제외.

---

## 2. 기술 스택

| 분류 | 사용 기술 |
|---|---|
| 프레임워크 | **Next.js 16.5 App Router** (Turbopack), React 19, TypeScript 5.9 |
| 스타일 | Tailwind CSS 4 (`@theme inline` + CSS 변수 테마) |
| 인증 | Auth.js(next-auth) **v5 beta**, JWT 세션, Kakao provider, `@auth/prisma-adapter` |
| DB | PostgreSQL (Neon, 싱가포르) + **Prisma 7** (`prisma-client` generator, `@prisma/adapter-pg`) |
| 파일 저장 | 배포: **Vercel Blob(비공개)** / 로컬: `./uploads` 폴더 |
| 검증 | zod 4 |
| 배포 | Vercel (`vercel.json` → region `sin1`), `main` 브랜치 push 시 자동 배포 |
| Node | 22.x |

> ⚠️ **Next.js 16은 학습 데이터와 다릅니다.** `params`/`searchParams`는 `Promise`이고 `await` 해야 합니다.
> 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 해당 가이드를 확인하세요(`AGENTS.md` 참고).

---

## 3. 디렉터리 구조

```
app/
  layout.tsx            루트 레이아웃 · 사이트 메타데이터(제목 템플릿 "%s · SSLOG", OG)
  page.tsx              첫 진입: 비로그인 → /login, 마지막 방문 그룹 → /g/[id], 없으면 /groups
  login/                카카오 로그인 화면
  groups/               내 그룹 목록 · 그룹 만들기 · 코드로 참여 · 승인 대기 중인 요청
  invite/[code]/        초대 링크 랜딩(비로그인: 카카오 버튼 / 로그인: 즉시 가입 또는 가입 요청)
  g/[groupId]/          ── 그룹 영역 (멤버만) ──
    layout.tsx          requireMember + lastVisitedAt 갱신(after())
    template.tsx        탭 전환 애니메이션(PageTransition)
    loading.tsx         스켈레톤 (부분 프리페치를 위해 필요)
    page.tsx            홈(달력 · 다가오는 계획 · 최근 추억 · 가입요청 배너)
    PlanRow.tsx / Calendar.tsx
    plans/              전체 계획 목록, new, [planId](상세), [planId]/edit, [planId]/history/new
    archive/            추억 탭(전체 · 계획별 · 계획 없는 추억 필터 ?plan=, 2열·3열 보기 ?view=)
    memories/           계획 없는 추억 new, [historyId]/edit
    manage/             그룹 관리(멤버 · 권한 · 초대하기 · 비공개 스위치 · 가입 요청 승인/거절)
  me/                   프로필 · 테마 · 알림 · 설정 · 탈퇴 (자체 layout/template/loading)
  actions/              서버 액션 (groups.ts, plans.ts, histories.ts, me.ts)
  api/
    auth/[...nextauth]/                Auth.js 핸들러
    media/[id]/                        미디어 조회(멤버 확인 → Blob 서명 URL 302 / 로컬은 Range 스트리밍)
    plans/[planId]/uploads|histories/  히스토리 업로드 토큰 · 작성
    groups/[groupId]/uploads|memories/ 추억 업로드 토큰 · 작성
    histories/[historyId]/             히스토리 수정
  privacy/ terms/ not-found.tsx manifest.ts icon.svg
components/
  nav/       AppShell(Page, TopBar), BottomNav(모바일), SideNav(데스크톱), PageTransition, PageSkeleton, nav-config
  history/   HistoryForm(업로드 · 크롭 · 순서), HistoryCard, HistoryMenu(⋮ 수정 · 고정 · 삭제), CropFrame
  ui/        Icon, Brand(LogoMark), SubmitButton, ConfirmButton, FormMessage, LegalPage
  MediaCarousel.tsx, NewPostMenu.tsx("새로 만들기" 드롭다운)
lib/
  db.ts              Prisma 클라이언트 싱글턴 (adapter-pg)
  session.ts         getSessionUserId / getCurrentUser / requireUser / requireMember / requirePlanMember
  roles.ts           권한 판정 함수 (canEditPlan, canDeletePlan, isLeader)
  join.ts            joinByCode — 초대코드/링크 가입 공통 로직
  invite.ts          초대코드 생성 · 정규화
  queries.ts         홈 데이터 등 공용 쿼리
  storage.ts         Blob/로컬 저장소 추상화, 서명 URL
  history-upload.ts  업로드 대상 확인 · 저장 경로 prefix
  history-routes.ts  업로드 토큰 · 히스토리 작성/수정 라우트 공용 구현
  media.ts           업로드 제한(개수 · 용량 · MIME)
  time.ts            한국 시간(KST) 계산 · 표시 유틸
  themes.ts          테마 목록 · 쿠키 이름
  site.ts            SITE_NAME, DESCRIPTION, SITE_URL, OG_IMAGE, shareMeta()
  generated/prisma/  Prisma 생성물 (git 미추적, `prisma generate`로 생성)
prisma/
  schema.prisma      데이터 모델
  migrations/        SQL 마이그레이션 (수기 작성 · 순서대로 적용)
public/og.png        링크 미리보기 이미지(1200×630, 고정 주소 — 카카오 캐시 문제로 쿼리 없는 경로 사용)
auth.ts              Auth.js 설정(카카오 프로필 매핑, JWT에 uid 저장, 로그인 시 프로필 동기화)
```

---

## 4. 데이터 모델 (prisma/schema.prisma)

```
User ─┬─< Membership >─┬─ Group ─┬─< Plan ─┬─< PlanParticipant >── User
      │   (role,        │         │         ├─< PlanItem ─< PlanItemCheck >── User
      │   lastVisitedAt)│         │         ├─< PersonalItem (userId)
      │                 │         │         ├─< Memo (userId?)
      ├─< JoinRequest >─┘         │         └─< History (planId?)
      │   (비공개 그룹 가입 요청)  └─< History ─< Media
      └─ Account / Session (Auth.js)
```

- 모든 id는 `cuid()`. 그룹/계획 삭제 시 하위 데이터는 **Cascade**, 작성자 삭제 시 `SetNull`.
- `Group.inviteCode` 6자리 unique, `Group.private` 비공개 여부.
- `Membership @@unique([userId, groupId])` — 멤버 확인의 핵심 인덱스.
- `JoinRequest @@unique([userId, groupId])` — 승인 시 트랜잭션으로 Membership upsert + 요청 삭제.
- `Plan.startsAt`은 **UTC 저장, 화면은 KST**. `notifyMinutes`는 자정부터 분(기본 600 = 오전 10시, null = 끔).
- `History.planId`가 없으면 "추억", 있으면 계획의 "히스토리". `pinnedAt`으로 고정(그룹당 3개).
- `Media.storageKey`는 저장소 경로(`<groupId>/<planId|memories>/<userId>/<uuid>.<ext>`). 영상은 `durationSec` 저장.

---

## 5. 핵심 아키텍처 패턴

### 5.1 인증 · 권한
- 세션은 JWT. `token.uid` → `session.user.id`.
- **서버 컴포넌트/액션은 반드시 `lib/session.ts` 헬퍼로 진입**합니다.
  - `requireUser()` — 비로그인이면 `/login`으로 redirect.
  - `requireMember(groupId)` — 멤버십 + 그룹 + 사용자를 **한 번의 쿼리**로 읽음. 비멤버는 `notFound()`. React `cache()`로 요청 내 중복 제거.
  - `requirePlanMember(planId)` — 계획이 속한 그룹의 멤버 확인.
- 권한 판정은 `lib/roles.ts`의 함수만 사용(UI 노출과 서버 검증 모두).
- API 라우트(`app/api/**`)는 `auth()`로 직접 세션을 확인하고 멤버십을 조회합니다.

### 5.2 데이터 변경 = 서버 액션
- `app/actions/*.ts`(`"use server"`). 폼 액션 시그니처는 `(boundArgs..., prevState: FormState, formData)` → `FormState = { error?: string; ok?: string } | undefined`.
- 클라이언트는 `useActionState`, `useOptimistic`, `useTransition`과 `SubmitButton`/`ConfirmButton`으로 호출.
- 변경 후 `revalidatePath(\`/g/${groupId}\`, "layout")` 등으로 캐시 무효화. **렌더 중에는 revalidatePath를 부를 수 없음**(그래서 `lib/join.ts`는 호출하지 않음).

### 5.3 그룹 가입 흐름 (`lib/join.ts`)
`joinByCode(userId, code)` → `"notfound" | "member" | "joined" | "requested"`
- 공개 그룹: Membership upsert(남아 있던 요청은 삭제) → `joined`
- 비공개 그룹: JoinRequest upsert → `requested` (그룹장이 `/g/[id]/manage`에서 승인/거절)
- 사용처: 코드 입력(`joinGroup` 액션), 초대 링크 페이지(`/invite/[code]`, 렌더 중 실행).
- 비로그인 초대 링크 → `signIn("kakao", { redirectTo: "/invite/<코드>" })` → 로그인 후 자동 가입.

### 5.4 미디어 업로드
- **배포(Blob)**: 브라우저가 `/api/.../uploads`에서 짧은 토큰을 받아 **Blob에 직접 업로드**(서버리스 4.5MB 본문 제한 회피) → 경로 목록만 JSON으로 `/api/.../histories|memories`에 보냄 → 서버가 `head()`로 실제 크기·MIME 재검증.
- **로컬**: multipart로 파일째 전송 → `./uploads`에 저장.
- 영상 길이는 브라우저가 읽어 함께 전송, 서버에서 60초 제한 검사. 실패 시 이미 올라간 파일 정리(`cleanupFail`).
- 조회는 항상 `/api/media/[id]` → 멤버 확인 → Blob이면 30분 서명 URL로 302.

### 5.5 성능 (탭 이동 속도)
- 각 영역에 `loading.tsx` 존재 → 동적 라우트도 부분 프리페치되어 탭이 즉시 전환됨. **새 동적 영역을 만들면 loading.tsx도 추가**하세요.
- `next.config.ts`의 `experimental.staleTimes.dynamic = 30` → 30초 내 재방문은 클라이언트 캐시.
- 페이지에서 독립 쿼리는 `Promise.all`로 병렬화. 부수효과(lastVisitedAt 갱신)는 `after()`로 응답 뒤에 실행.

### 5.6 UI · 스타일 규칙
- 테마: `<html>`에 `sl t-<테마>` 클래스(테마는 쿠키 `sslog-theme` + User.theme), 색은 CSS 변수(`--accent`, `--surface`, `--fg-2` …) → Tailwind 토큰(`bg-accent`, `text-fg-2`, `bg-surface`)으로 사용. **하드코딩 색 금지**.
- 레이아웃: 모바일 `BottomNav`(z-30) / 데스크톱 `SideNav`. 페이지는 `components/nav/AppShell`의 `Page`, `TopBar` 사용.
- 애니메이션(`app/globals.css`의 `sl-*`)은 **`animation-fill-mode: backwards`** 를 씁니다. `both`/`forwards`로 바꾸면 끝난 뒤에도 transform이 남아 stacking context가 생기고, 드롭다운·메뉴가 뒤 요소에 가려집니다.
- 드롭다운/메뉴는 `z-40` 이상(하단 내비 위).
- 아이콘은 `components/ui/Icon.tsx`의 이름 기반 SVG.

### 5.7 메타데이터 · 링크 미리보기
- 루트: `title: { default: "SSLOG", template: "%s · SSLOG" }`, `metadataBase = SITE_URL`.
- 페이지별 OG는 `shareMeta(title, description)`(lib/site.ts) 사용 — Next는 `openGraph` 객체를 통째로 교체하므로 이미지·siteName을 다시 넣어야 함.
- 초대 링크: `title: { absolute: "'그룹명' 그룹 초대" }`.
- OG 이미지는 `public/og.png` 고정 주소(카카오톡 미리보기 호환).

### 5.8 시간대
- DB는 UTC, 화면·입력은 KST. 날짜 계산은 반드시 `lib/time.ts`(`kst`, `fromKstInput`, `startOfTodayKst`, `ddayLabel`, `planPhase` 등)를 사용하세요. `new Date().getDate()` 같은 로컬 시간 API 직접 사용 금지(서버는 UTC).

---

## 6. 개발 · 배포 워크플로

```bash
npm install
npm run dev          # http://localhost:5000
npm run typecheck    # tsc --noEmit
npm run build        # prisma generate && next build
```

- 환경변수: `.env.example` 참고(`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `AUTH_SECRET`, `AUTH_KAKAO_ID/SECRET`, `BLOB_READ_WRITE_TOKEN`, `UPLOAD_DIR`). **`.env`·`.env.local`·`.vercel`은 절대 커밋/출력 금지.**
- 브랜치: 작업은 `feat/v1-web`, 운영은 `main`. `main`에 push하면 Vercel이 자동 배포(`vercel-build` = generate → **migrate deploy** → build).
- 커밋 메시지 형식: `[Feat] ...`, `[Fix] ...` (한국어 요약).

### 마이그레이션 규칙
1. `prisma/schema.prisma` 수정
2. SQL 생성: `npx prisma migrate diff --from-schema <이전 schema> --to-schema prisma/schema.prisma --script`
3. `prisma/migrations/<YYYYMMDDHHMMSS>_<이름>/migration.sql`로 저장
4. 적용: `npx prisma migrate deploy` (배포 빌드에서도 자동 실행)

> ⚠️ **로컬 개발 환경이 운영 DB를 공유할 수 있습니다.** 스키마 변경·데이터 삭제는 운영에 바로 영향을 주므로 **사람의 명시적 승인 없이 실행하지 마세요.** `prisma migrate dev`/`reset`처럼 DB를 초기화할 수 있는 명령은 사용 금지.

### 줄바꿈
- 파일마다 CRLF/LF가 섞여 있습니다(`core.autocrlf=true`). 편집 시 원래 줄바꿈을 유지하세요.

---

## 7. 수정 시 체크리스트 (LLM용)

1. Next.js 16 API를 쓰기 전 `node_modules/next/dist/docs/` 확인.
2. 서버 진입점에서 `requireUser`/`requireMember`/`requirePlanMember`로 권한 확인, 권한 판정은 `lib/roles.ts`.
3. 데이터 변경은 서버 액션 + `revalidatePath`. 렌더 중에는 revalidate 금지.
4. 사용자 문구는 한국어 존댓말, 색은 테마 토큰, 애니메이션은 `backwards`.
5. 새 동적 라우트 영역엔 `loading.tsx`.
6. 시간은 `lib/time.ts`, 업로드 제한은 `lib/media.ts`, 사이트 상수는 `lib/site.ts`.
7. 스키마 변경 시 수기 마이그레이션 추가 + 사람 승인.
8. 끝나면 `npm run typecheck` → `npm run build`로 확인. 로그인 이후 화면은 카카오 로그인이 필요해 자동 확인이 어려우니, 확인하지 못한 부분은 명시하세요.

## 8. 미구현 · 향후 과제
- 당일 알림 발송(설정값 `Plan.notifyMinutes`만 저장됨, `/me/notifications`는 안내 화면).
- 자동화 테스트 없음(타입체크 + 빌드 + 수동 확인).
