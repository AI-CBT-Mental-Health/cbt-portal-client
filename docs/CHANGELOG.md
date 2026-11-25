# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- ESLint plugin: `eslint-plugin-jsx-a11y` cho accessibility trên Radix components.
- ESLint plugin: `eslint-config-prettier` để lint không đụng format.
- Scripts: `format`, `format:check`, `lint:fix`.
- File `.env.development` mặc định cho dev (không chứa secret).
- Section "Nova preset quy ước" và section "Semantic Versioning" trong README.
- **Tìm kiếm trong hộp thư chat** (`/client/chat`) — ô tìm kiếm trên sidebar
  khớp theo biệt danh, mã định danh (`@unique-code`) và nội dung tin nhắn cũ.
  - Domain `features/chat/domain/inboxSearch.js`: `matchInboxIdentity` +
    `matchInboxMessages` — phân loại kết quả thành nhãn "Khớp biệt danh",
    "Khớp ID", "Tin nhắn cũ".
  - Hook `features/chat/data/useInboxMessageSearch.js`: tìm tin nhắn **phía
    client** sau khi tải lịch sử, debounce 350 ms, `AbortController` huỷ request
    (qua `apiFetch` hỗ trợ `opts.signal`), đọc nhiều trang lịch sử theo `nextCursor`.
  - Tin nhắn mã hoá chỉ tìm được khi vault đang mở khoá (private key còn trong
    RAM) và giải mã được; vault khoá → fail-closed + cờ `locked` với hướng dẫn
    "Mở khóa chat để tìm đầy đủ tin nhắn mã hóa."
  - Sidebar giữ layout cuộn độc lập (`min-h-0` + `overflow-hidden` + `ScrollView`
    `height="100%"`); chỉ vùng danh sách thread cuộn, khung chat và tiêu đề giữ
    nguyên.
  - Tài liệu: `docs/CHAT_SEARCH.md`.

### Changed
- `useAuthStore`: bỏ `isHydrating` ra khỏi persisted state, dùng
  `useIsHydrating()` derived từ `useAuthStore.persist.hasHydrated()`.
  Fix race condition khi reload `/user` đã login.
- `AppShell` + `RoleGuard` đổi sang dùng `useIsHydrating()`.
- `apiFetch` (`src/core/http/httpClient.js`) hỗ trợ `opts.signal` → huỷ được
  request HTTP thật (dùng cho tìm kiếm tin nhắn trong hộp thư).
- `ChatInboxList`: aria-label của ô tìm kiếm đổi thành "Tìm cuộc trò chuyện theo
  biệt danh, ID hoặc tin nhắn cũ"; tên hiển thị ẩn mã định danh (`@...`).

## [0.2.0] - 2026-09-15

### Added
- **EPIC 1 — AI Matching + Onboarding** (US1.1 + US1.2).
  - Feature `matching`: domain (typedefs, Zod schemas, weighted scoring algorithm,
    validateIntakeUseCase), data (matchingRepository with mock + http switch,
    matchingQueries with TanStack Query), UI (MatchingIntakePage 2-step,
    TherapistRecommendationsPage, DemographicsForm, Phq9Questionnaire,
    TherapistMatchCard, MatchScoreBadge).
  - Routes: `/match/intake`, `/match/recommendations` (protected by RoleGuard ROLE_USER).
  - UserDashboardPage: CTA button "Bắt đầu ghép cặp".
- User typedef: thêm optional fields `gender`, `dateOfBirth`, `symptomDurationMonths`.
- Mock mode toggle: `VITE_USE_MOCK` env variable (default: true).
- Tài liệu: `docs/MATCHING.md` — giải thích thuật toán PHQ-9 + weighted scoring 5 factors,
  lý do chọn phương pháp, hướng dẫn migrate sang BE thật, testing guide.

## [0.1.0] - 2026-09-12

### Added
- Initial project setup (React 19 + Vite 8 + JavaScript + JSDoc).
- Stack: Tailwind v4, shadcn/ui (Radix + Nova preset), Zustand, TanStack Query,
  React Router 7, RHF + Zod, Axios, dayjs.
- Feature `auth`: login/register page, repository, queries, schemas.
- Feature `session`: domain (Session/Message/AiAnalysis), repository, queries,
  UI components (ChatMessage/ChatComposer/AiSuggestionPanel/SessionHeader),
  IntakePage + SessionRoomPage + SessionSummaryPage (mock).
- Layout routing 2 nhánh: `<AuthLayout>` (public) + `<AppShell>` (auth + header).
- RoleGuard theo role.
- HTTP client (`axios` instance) + ApiError chuẩn hoá.
- QueryProvider (TanStack Query) + ToastContainer (zustand store).
- ErrorBoundary cho toàn app.
- Env validation bằng Zod.
- JSDoc typedef đầy đủ cho các entity chính.