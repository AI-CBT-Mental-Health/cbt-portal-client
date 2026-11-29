# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- **Trang bài tập của client** (`ClientExercisesPage`): bỏ các tab gây rối
  "Thư viện" (catalog worksheet tĩnh) và "Ôn tập nhanh" (quiz ngẫu nhiên) —
  giữ lại "Của tôi" (bài cần làm) và "Đã nộp" (bài + điểm + nhận xét).
- **Trang giao bài tập của tham vấn viên** (`TherapistLearningResourcesPage`):
  bỏ tab "Ngân hàng câu hỏi", chỉ còn tab "Bài tập đã giao".
- Route `/therapist/quiz-bank` redirect về `/therapist/assignments`.
- Route `/admin/question-bank` bị gỡ cùng hệ thống quiz.

### Removed
- **Hệ thống quiz** (FE): `features/quiz/` (builder, player, kết quả, chấm
  điểm, timer, Excel parser, AI quiz adapter) và `features/questionBank/`.
  - Gỡ `QuizBuilder`, `QuizAssignmentDialog`, `ClientQuizPage`,
    `ClientQuizAttemptPage`, `NextQuizHero`, `QuizResultInbox`.
  - Gỡ hook AI `useAiQuizGen` (`POST /ai/quiz/generate`).
  - Gỡ E2E `tests/e2e/06-quiz-ai.spec.js`.
- Gỡ khỏi `features/exercises/domain/homeworkNormalize.js` nguồn `quiz` — chỉ
  còn nguồn `exercise`; 2 bộ enum status (`assigned|in_progress|completed` vs
  `assigned|in_progress|submitted|graded`) được hợp nhất còn 1.

### Added
- **Bài tập: mô hình nộp tệp (thay cho hệ thống quiz)** — đang triển khai.
  - Tham vấn viên giao bài chỉ còn **hướng dẫn + hạn nộp** (kèm rubric tuỳ
    chọn) — bỏ luồng soạn câu hỏi trắc nghiệm.
  - Client: task list gọn trong khóa học → mở bài → đọc hướng dẫn → tải tệp
    lên → nộp → xem điểm, nhận xét và **lịch sử các lần nộp**.
  - Tái dùng module `exercises` của BE (`/exercises/:id/work`,
    `/exercises/:id/work/review`, `/exercises/:id/files`) — đã có sẵn cơ chế
    version + review + file upload.
  - Tài liệu: mục "Bài tập: mô hình nộp tệp" trong
    [`README.md`](./README.md).
- **Trợ lý AI theo ngữ cảnh cho 4 vai trò** (`/ai/assist` của BE):
  - `features/ai/ui/ContextAssistant.jsx` — panel dùng chung: nhập câu hỏi,
    tuỳ chọn chia sẻ nội dung, hiển thị nguồn + thời điểm dữ liệu, nút
    "Đưa bản nháp vào trình soạn thảo".
  - Mapping capability theo vai trò: client (`overview`, `progress`, `lesson`,
    `worksheet`, `conversation`), therapist (`overview`, `soap`), supervisor
    (`operations`, `intake`, `safety`), admin (`operations`, `content`).
  - Xử lý 6 trạng thái trả về bằng thông điệp tiếng Việt: `ready`,
    `disabled`, `insufficient_data`, `quota_exceeded`, `stale`, `unavailable`.
    Khi không `ready`, các thao tác gốc của trang vẫn dùng được.
  - `core/ai/aiClient.js` — wrapper gọi BE (không gọi provider trực tiếp);
    retry tối đa 2 lần với ngân sách thời gian 75s, trả `null` khi fail để
    caller fallback. `/ai/crisis/detect` **không** retry (đường an toàn).
- **Bản nháp SOAP có version + duyệt** (`features/ai/ui/SoapDraftPanel.jsx`):
  tạo draft, lưu bản sửa (optimistic lock theo `version`), duyệt, xem lịch
  sử phiên bản. Bản đã duyệt không sửa được ở UI.
- **Đề xuất lịch bằng tiếng Việt** (`features/schedule/ui/ScheduleAssistant.jsx`):
  gọi `/ai/schedule-draft`, trả đề xuất **chưa lưu** để therapist kiểm tra
  và xung đột trước khi xác nhận.
- ESLint plugin: `eslint-plugin-jsx-a11y` cho accessibility trên Radix components.
- ESLint plugin: `eslint-config-prettier` để lint không đụng format.
- Scripts: `format`, `format:check`, `lint:fix`.
- File `.env.development` mặc định cho dev (không chứa secret).
- Section "Nova preset quy ước" và section "Semantic Versioning" trong README.
- Section "Trợ lý AI theo ngữ cảnh (4 vai trò)" trong README.
- Tài liệu: `docs/AI_REDIS.md` — chuyên đề AI + Redis phía frontend.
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