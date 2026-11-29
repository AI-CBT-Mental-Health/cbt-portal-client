# cbt-portal-client (MIND Portal)

> Client React cho hệ thống **MIND** — nền tảng trị liệu nhận thức hành
> vi (CBT) hỗ trợ tham vấn viên và thân chủ, điều trị trầm cảm cho
> người Việt.

SPA React 19 mount 4 layout (Public / Auth / Dashboard cho 4 role /
IntakeGuard), kết nối BE ở
[`api-cbt-portal-client`](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/README.md)
(repo BE riêng — xem [`docs/REPOSITORY.md`](./docs/REPOSITORY.md)).

## Mục lục

- [Stack & phiên bản](#stack--phiên-bản)
- [Yêu cầu môi trường](#yêu-cầu-môi-trường)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Tooling — sử dụng CLI chính thức](#tooling--sử-dụng-cli-chính-thức)
- [Quy ước preset shadcn Nova 2026](#quy-ước-preset-shadcn-nova-2026)
- [Kiến trúc 4 layout](#kiến-trúc-4-layout)
- [Pattern feature mẫu](#pattern-feature-mẫu)
- [Routes theo role](#routes-theo-role)
- [Bài tập: mô hình nộp tệp](#bài-tập-mô-hình-nộp-tệp-thay-cho-hệ-thống-quiz)
- [Scripts tiện ích](#scripts-tiện-ích)
- [Cấu hình môi trường](#cấu-hình-môi-trường)
- [Mock JSON & Cloudinary](#mock-json--cloudinary)
- [E2E test (Playwright)](#e2e-test-playwright)
- [Phạm vi giai đoạn hiện tại](#phạm-vi-giai-đoạn-hiện-tại)
- [Troubleshooting](#troubleshooting)

---

## Stack & phiên bản

| Hạng mục | Công nghệ | Phiên bản (xem `package.json`) |
| --- | --- | --- |
| Runtime | Node.js | 22.x+ (khớp với BE) |
| Framework | React | `^19.2.8` |
| Build | Vite + `@vitejs/plugin-react` | `^8.3.0` / `^6.1.1` |
| Styling | Tailwind CSS (CSS-first) + `@tailwindcss/vite` | `^4.3.3` |
| Animation | `tw-animate-css` (compat Tailwind v4, thay cho `tailwindcss-animate`) | – |
| Routing | `react-router-dom` (data routers) | `^7.18.3` |
| Server state | TanStack Query | `^5.102.8` |
| Client state | Zustand (persist localStorage) | `^5.0.15` |
| Forms | `react-hook-form` + `@hookform/resolvers` + Zod | `^7.89.0` / `^5.9.1` / `^4.6.5` |
| HTTP | `axios` (instance duy nhất tại `src/core/http`) | `^1.20.0` |
| Date | `date-fns` | `^4.4.0` |
| UI | shadcn/ui (Radix base, preset Nova + Geist font) — generate qua CLI chính thức | – |
| Icons | `lucide-react` | `^1.45.0` |
| Drag-drop | `@dnd-kit/core` / `@dnd-kit/sortable` / `@dnd-kit/utilities` | `^6.3.1` / `^10.0.0` / `^3.2.2` |
| Realtime | `socket.io-client` | `^4.8.4` |
| Media | `@cloudinary/react` + `@cloudinary/url-gen` | `^1.14.4` / `^1.22.0` |
| Sheet | `xlsx` (admin import) | `^0.18.5` |
| Crypto | `@noble/ciphers` / `@noble/curves` / `@noble/hashes` / `@scure/bip39` | `^2.4.0` |
| Font | `@fontsource-variable/geist` | `^5.3.0` |
| Toasts | `sonner` | `^2.0.8` |
| Test | Vitest + `@testing-library/jest-dom` + `jsdom` | `^5.0.3` / `^7.0.1` / `^30.1.1` |
| E2E | Playwright | `^1.64.0` |

> **Tailwind v4 — CSS-first**: KHÔNG dùng PostCSS, KHÔNG có `tailwind.config.js`.
> Mọi config nằm trong `src/index.css` qua `@theme` / `@import "tailwindcss"`.
> PostCSS vẫn có trong devDependencies vì một số plugin của shadcn cần.

---

## Yêu cầu môi trường

| Tool | Phiên bản | Kiểm tra |
| --- | --- | --- |
| **Node.js** | 22.x+ | `node --version` |
| **npm** | 10.x+ | `npm --version` |
| **Backend** `api-cbt-portal-client` | đang chạy ở `localhost:3000` | `curl http://localhost:3000/api/v1/health` |
| **WSL Ubuntu** (chỉ cần khi chạy E2E full-flow) | 22.04+ | `wsl -l -v` |
| **Playwright Chromium** (chỉ cần khi chạy E2E) | 1.64+ | `npx playwright --version` |

FE dùng **Vite dev server** ở `http://localhost:5173` và proxy `/api` +
`/chat` (WebSocket) sang BE ở `http://localhost:3000` (xem `vite.config.js`).
Nhờ proxy này, E2E test chạy 1 origin duy nhất (FE), tránh đụng CORS.

---

## Cấu trúc thư mục

```
cbt-portal-client/
├── public/
│   ├── favicon.svg                  # Favicon chính — hoa sen vector, NỀN TRONG SUỐT
│   ├── favicon-tile.svg             # Bản nền trắng bo tròn (tab nền tối, PWA tile)
│   ├── favicon.ico                  # Fallback 16/32/48 cho trình duyệt cũ, tab cũ (nền trong suốt)
│   ├── apple-touch-icon.png         # iOS home screen (180×180, nền trắng đặc — iOS tự bo góc)
│   ├── icon-192.png / icon-512.png  # Icon PWA "any" (nền trắng đặc — Android bỏ qua alpha)
│   ├── icon-maskable-512.png        # Icon PWA "maskable" (cánh sen thu về vùng an toàn 80%)
│   ├── site.webmanifest             # PWA manifest (tên, màu theme, icon)
│   ├── sw.js                        # Service Worker — Web Push notification
│   └── images/                      # Ảnh tĩnh + ảnh home/ tối ưu WebP
│   │   ├── header-logo.png          # Logo đầy đủ (emblem + wordmark) dùng ở header/footer
│   │   └── logo-mark-512.png        # Chỉ emblem hoa sen, nền trong suốt (dùng linh hoạt)
│
├── src/
│   ├── app/
│   │   ├── App.jsx                  # Providers + Router + HandoutServiceBridge
│   │   ├── router.jsx               # 4 layout nhánh: Public / Auth / Dashboard / IntakeGuard
│   │   └── providers/
│   │       ├── QueryProvider.jsx    # TanStack Query client (retry=1, staleTime=30s)
│   │       └── ToastContainer.jsx
│   │
│   ├── core/                        # Cross-cutting concerns
│   │   ├── http/                    # httpClient (axios) + apiError
│   │   ├── ai/                      # aiClient.js — wrapper gọi BE /ai/* (không gọi provider trực tiếp)
│   │   ├── config/env.js            # Zod-validated env (VITE_API_URL, Cloudinary, Firebase, ...)
│   │   └── errors/ErrorBoundary.jsx
│   │
│   ├── components/                  # shadcn/ui primitives (CLI-generated)
│   │   └── ui/                      # button, input, textarea, card, dialog, dropdown-menu, label, badge, sonner, ...
│   │                                # + *.variants.js (cva) tách riêng theo rule react-refresh
│   │
│   ├── lib/                         # utils thuần
│   │   └── utils.js                 # re-export `cn` từ package `cn`
│   │
│   ├── shared/
│   │   ├── components/
│   │   │   ├── PublicLayout.jsx     # Marketing routes (header public, không auth)
│   │   │   ├── AuthLayout.jsx       # /login, /register (không redirect về /login khi chưa auth)
│   │   │   ├── DashboardShell.jsx   # 4 role × dashboard (header user + RoleGuard)
│   │   │   ├── IntakeGuard.jsx      # Chặn client chưa intake
│   │   │   ├── RoleGuard.jsx
│   │   │   ├── TopNav.jsx, MegaMenu.jsx, UserAvatarDropdown.jsx
│   │   │   └── LoadingScreen.jsx
│   │   ├── constants/               # roles.js, severity.js, design-tokens.js, top-nav.constants.js
│   │   └── hooks/                   # useDebouncedValue, ...
│   │
│   ├── stores/                      # Zustand global stores
│   │   ├── authStore.js             # persist localStorage
│   │   ├── dossierStore.js
│   │   └── activeThreadStore.js
│   │
│   ├── features/                    # MỖI FEATURE = domain + data + ui
│   │   ├── auth/                    # login, register, session
│   │   ├── session/                 # FEATURE MẪU — đầy đủ pattern
│   │   ├── matching/                # EPIC 1 — AI therapist matching + onboarding (PHQ-9)
│   │   ├── chat/                    # Realtime chat (Socket.IO client) + E2E crypto
│   │   ├── connection-requests/     # Connection request flow (client ↔ counselor ↔ supervisor)
│   │   ├── account-deletion/        # Right-to-delete (Phase 10)
│   │   ├── notification-preferences/# Notification settings (Phase 9)
│   │   ├── ai/                      # Trợ lý AI: ContextAssistant (4 vai trò) + SoapDraftPanel + hook useAi
│   │   ├── alerts/, articles/, clients/, counselors/, crisis/
│   │   ├── content/, curricula/, gad7/, handouts/, home/
│   │   ├── phq9/, schedule/, treatment/
│   │   ├── clinical/                # Bài tập lâm sàng (ABC, thought record, exposure, ...)
│   │   └── admin/                   # User mgmt, analytics, sessions
│   │
│   ├── pages/                       # 68 route-level pages (compose features)
│   │   ├── HomePage.jsx, AboutPage.jsx, ContactPage.jsx, ...
│   │   ├── client/  (Dashboard, Intake, Mood, Exercises, Articles, Counselors, Chat, ...)
│   │   ├── therapist/  (Dashboard, Notes, Inbox, Clients, Assignments, Schedule, Profile, Chat, ...)
│   │   ├── supervisor/  (Dashboard, Reports, Threads, Clients)
│   │   ├── admin/  (Dashboard, Users, Counselors, Courses, Articles, FAQ, HowItWorks,
│   │   │             Partners, Testimonials, CoursesMarketing, CrisisResources, Stats, Library, Alerts,
│   │   │             Sessions, Reports, HomeVideos)
│   │   ├── NotFoundPage.jsx
│   │   ├── LoginPage.jsx, RegisterPage.jsx
│   │   └── ... (xem src/app/router.jsx để biết đầy đủ)
│   │
│   ├── main.jsx
│   └── index.css                    # @import "tailwindcss"; + @theme tokens
│
├── tests/
│   ├── e2e/                         # Bộ E2E cũ (đặc thù từng scenario)
│   │   ├── 01-auth-and-status.spec.js
│   │   ├── 02-client-chat.spec.js
│   │   ├── 03-client-matching.spec.js
│   │   ├── 04-submission-ai.spec.js
│   │   ├── 05-soap-draft.spec.js
│   │   └── zz-debug-chat.spec.js
│   ├── e2e-full-flow/               # Bộ E2E full-flow chuẩn doanh nghiệp
│   │   ├── helpers/                 # global-setup, screenshot, api, auth
│   │   ├── pages/                   # Page Object Models
│   │   ├── fixtures/                # Custom Playwright fixtures + user factory
│   │   ├── flows/                   # 00-smoke.spec.js + 01-full-flow.spec.js
│   │   ├── artifacts/               # screenshots/ + html-report/ + test-results.json (KHÔNG commit)
│   │   └── README.md                # Hướng dẫn chi tiết
│   └── (unit tests đặt cạnh source: *.test.jsx)
│
├── tools/                           # CLI tool (homepage image fetch/optimize)
│   ├── fetch-home-images.mjs
│   └── optimize-home-images.mjs
│
├── playwright.config.js             # Config cho bộ e2e full-flow
├── jsconfig.json                    # Path alias cho IDE
├── vite.config.js                   # Plugin + alias + proxy /api + /chat
└── .env.development                 # Defaults dùng chung (commit được)
```

---

## Tooling — sử dụng CLI chính thức

```bash
# Khởi tạo shadcn cho project Vite (chạy 1 lần, đã init sẵn)
npx shadcn@latest init --template vite --base radix --preset nova --yes --force --silent

# Thêm component mới (chạy khi cần)
npx shadcn@latest add <component-name> --yes --silent --overwrite
# Ví dụ:
npx shadcn@latest add toast sonner dropdown-menu --yes --silent --overwrite
```

Sau khi `init`, file `components.json` được sinh ra với alias chuẩn:

- `components` → `@/components` (`src/components/`)
- `utils` → `@/lib/utils` (`src/lib/`)
- `ui` → `@/components/ui/` (`src/components/ui/`)

> **Quy ước team**: KHÔNG tự sửa code trong `src/components/ui/*.jsx` —
> sửa = phải regenerate bằng CLI hoặc đẩy lên upstream shadcn. Ngoại lệ:
> file `*.variants.js` tách riêng để fix rule `react-refresh/only-export-components`.

---

## Quy ước preset shadcn Nova 2026

Preset shadcn Nova 2026 sinh code theo 3 điểm khác so với preset cũ —
phải biết để debug:

1. **Helper `cn` đến từ package `cn` trên npm** (do chính shadcn-ui
   publish), KHÔNG phải `clsx + tailwind-merge` tự build. `src/lib/utils.js`
   chỉ re-export:
   ```javascript
   export { cn } from "cn"
   ```
   → Một số file generate sẽ import trực tiếp `from "cn"` (card, label,
   dialog, textarea, dropdown-menu, input). Một số khác (button, badge)
   import qua `@/lib/utils`. Cả hai đều OK, cùng 1 implementation.

2. **Animation plugin là `tw-animate-css`** thay cho `tailwindcss-animate`
   (compat Tailwind v4). Đã import trong `src/index.css`.

3. **`@radix-ui/*` import trực tiếp** (KHÔNG dùng umbrella package
   `radix-ui`) — vd `import { Slot } from '@radix-ui/react-slot'`. Có
   sẵn các package: `@radix-ui/react-checkbox`, `react-dialog`,
   `react-popover`, `react-popper`, `react-select`, `react-tabs`.

**Khi nào cần regenerate thủ công:**

- Upgrade shadcn → chạy lại `npx shadcn@latest add` cho từng component
  cần update.
- Thêm component mới → `npx shadcn@latest add <name>`.
- **KHÔNG sửa tay** các file trong `src/components/ui/**` (trừ
  `*.variants.js` đã được re-tách thủ công).

---

## Kiến trúc 4 layout

`src/app/router.jsx` chia 4 nhánh layout với vai trò khác nhau:

| Layout | File | Route | Mục đích |
| --- | --- | --- | --- |
| **PublicLayout** | `src/shared/components/PublicLayout.jsx` | `/`, `/about`, `/contact`, `/counselors`, `/articles`, ... | Trang marketing public, không auth. |
| **AuthLayout** | `src/shared/components/AuthLayout.jsx` | `/login`, `/register` | Public, KHÔNG redirect về `/login` khi chưa auth (ngược lại sẽ không vào được `/register`). |
| **DashboardShell** | `src/shared/components/DashboardShell.jsx` | `/client/*`, `/therapist/*`, `/supervisor/*`, `/admin/*` | Header user + auth check (redirect `/login` nếu chưa auth) + `<RoleGuard>`. Nhận prop `role` để render nav phù hợp. |
| **IntakeGuard** | `src/shared/components/IntakeGuard.jsx` | Một số route client (vd `/client/counselors`) | Chặn client chưa hoàn tất intake (PHQ-9 + demographics) → redirect về `/client/intake`. |

> Khi thêm route mới, **tự hỏi**: trang này cần header user không? Cần
> check auth không? Cần intake chưa? → Chọn đúng nhánh + guard.

### Quy tắc vàng

1. **Domain layer** (`features/<feature>/domain/`) KHÔNG import React/axios.
   Chỉ typedef + use-case thuần.
2. **Data layer** (`features/<feature>/data/<feature>Queries.js`) là cổng DUY
   NHẤT gọi `httpClient`. Component không gọi trực tiếp.
3. **Queries/mutations** wrap TanStack Query, có query keys + invalidation.
4. **UI layer** (`features/<feature>/ui/`) chỉ compose components + gọi
   hooks từ data layer.
5. **State server** (TanStack Query) **tách bạch** với **state client**
   (Zustand).
6. **Không tự viết shadcn UI primitive** — luôn dùng CLI
   `npx shadcn@latest add`. Tách `*.variants.js` nếu cần dùng `cva` ở
   nơi khác.
7. **Alias chuẩn shadcn** (`@/components`, `@/lib/utils`) — KHÔNG đổi
   thành `@/core/ui` hay tương tự để plugin/AI agent/tooling vẫn hiểu.
8. **Chọn đúng layout + guard** khi thêm route (xem bảng ở trên).
9. **Dùng `date-fns`** cho mọi format date (KHÔNG dùng `dayjs` / `moment`).
10. **HandoutService bridge** — `App.jsx` wire `setHandoutService(...)` 1 lần
    global để mọi component gọi `executeHandout(...)` đều có schema. Khi
    server thêm schema mới → query refetch → service tự cập nhật.

---

## Pattern feature mẫu (xem `features/session/`)

```
features/session/
├── domain/
│   ├── session.js                  # JSDoc typedef + factory
│   ├── sessionSchemas.js           # Zod schemas
│   └── analyzeMessageUseCase.js
├── data/
│   ├── sessionRepository.js        # Cổng gọi httpClient
│   └── sessionQueries.js           # useSessionQuery, useStartSessionMutation, ...
├── ui/
│   ├── pages/                      # IntakePage, SessionRoomPage, SessionSummaryPage
│   └── components/                 # ChatMessage, ChatComposer, AiSuggestionPanel, SessionHeader
└── index.js                        # Public API
```

### Feature `matching/` (EPIC 1 — AI Matching + Onboarding)

Onboarding 2 bước (Demographics → PHQ-9) → submit → recommendations page
hiển thị therapist cards sort theo match score.

```
features/matching/
├── domain/
│   ├── matching.js                 # JSDoc typedefs + PHQ9_QUESTIONS, SEVERITY_LABELS
│   ├── matchingSchemas.js          # Zod schemas
│   ├── matchingScoring.js          # Pure: weighted 5-factor scoring
│   └── validateIntakeUseCase.js
├── data/
│   ├── matchingRepository.js       # http switch (VITE_USE_MOCK đã bỏ — dùng real API)
│   └── matchingQueries.js          # useSubmitIntakeMutation, useRecommendationsQuery
├── ui/
│   ├── pages/                      # MatchingIntakePage, TherapistRecommendationsPage
│   └── components/                 # DemographicsForm, Phq9Questionnaire, TherapistMatchCard, MatchScoreBadge
└── index.js
```

**Mock mode**: `VITE_USE_MOCK` đã được **loại bỏ** khỏi env schema (xem
`src/core/config/env.js`). FE giờ gọi trực tiếp BE — khi BE chưa sẵn
sàng, một số feature vẫn có `useMock*Repository` fallback trong
`features/<feature>/data/`.

**Thuật toán**: Weighted sum 5 yếu tố — specialty (40%) + experience
(25%) + age (15%) + gender (10%) + rating (10%). Chi tiết tại
[`docs/MATCHING.md`](./docs/MATCHING.md).

---

## Trợ lý AI theo ngữ cảnh (4 vai trò)

FE **không** gọi provider AI trực tiếp. Mọi lời gọi đi qua BE
(`/api/v1/ai/*`) để giữ secret, audit, quota và kiểm soát quyền ở server.

### Thành phần

| File | Vai trò |
| --- | --- |
| `src/core/ai/aiClient.js` | Wrapper gọi BE. Mọi hàm trả `result \| null` — `null` = AI fail, caller fallback |
| `src/features/ai/data/useAi.js` | Hook TanStack Query cho các endpoint AI trực tiếp (crisis, chat, thought record, matching, SOAP) |
| `src/features/ai/ui/ContextAssistant.jsx` | Panel trợ lý theo ngữ cảnh — dùng chung cho 4 vai trò |
| `src/features/ai/ui/SoapDraftPanel.jsx` | Panel soạn/lưu/duyệt bản nháp SOAP có version |
| `src/features/schedule/ui/ScheduleAssistant.jsx` | Đề xuất lịch bằng tiếng Việt (therapist) |

### `ContextAssistant` — nơi dùng theo vai trò

| Vai trò | Nơi dùng | `capability` |
| --- | --- | --- |
| Client | `ClientDashboardPage` | `overview` — bản tin cá nhân |
| Client | `ClientMoodPage` | `progress` — diễn giải nhật ký mood |
| Client | `ClientScreeningPage` | `progress` — giải thích PHQ-9/GAD-7 |
| Client | `LearningWorkspace` (buổi học) | `lesson` — hỏi đáp nội dung buổi học |
| Client | `LessonWorksheet` | `worksheet` — gợi mở từng bước khi làm bài tập |
| Client | `ChatThread` | `conversation` — soạn nháp từ nội dung **tự chủ động chia sẻ** |
| Therapist | `TherapistDashboardPage` | `overview` — chuẩn bị công việc |
| Therapist | `TherapyLearningPage` | `overview` + `clientId` — chuẩn bị buổi gặp |
| Therapist | `TherapistNotesPage` + `SoapDraftPanel` | `soap` — soạn SOAP có duyệt |
| Therapist | `ScheduleAssistant` (`/ai/schedule-draft`) | (endpoint riêng) — đề xuất lịch bằng tiếng Việt |
| Supervisor | `SupervisorDashboardPage` | `operations` — tổng hợp vận hành |
| Supervisor | `SupervisorQueuePage` | `intake` + `clientId` + `resourceId` — tóm tắt intake |
| Supervisor | `SupervisorThreadsPage` | `safety` + `clientId` — soạn nháp ghi chú xử lý cảnh báo |
| Admin | `AdminReportsPage` | `operations` — diễn giải số liệu |
| Admin | `ArticleEditorModal` | `content` — soạn nội dung quản trị (bản nháp, chưa publish) |

> `contextVersion` (nếu truyền) dùng làm phần của `key` để React remount
> panel khi ngữ cảnh đổi (đổi client, đổi thread, đổi bộ kết quả) → tránh
> hiển thị gợi ý cũ.

### Trạng thái trả về

Panel hiển thị thông điệp tiếng Việt cho từng `status` (không dùng raw
error):

| `status` | Ý nghĩa | Hành động của người dùng |
| --- | --- | --- |
| `ready` | Có kết quả + nguồn | Đọc / chấp nhận bản nháp |
| `disabled` | Tính năng bị tắt bằng cờ | Dùng tiếp luồng gốc |
| `insufficient_data` | Chưa đủ dữ liệu nguồn | Dùng tiếp luồng gốc |
| `quota_exceeded` | Hết hạn mức AI | Dùng tiếp luồng gốc |
| `stale` | Dữ liệu đổi trong lúc gọi | Tạo lại gợi ý |
| `unavailable` | Provider lỗi / output bị từ chối | Dùng tiếp luồng gốc |

Khi `status !== 'ready'`, panel **không** chặn các thao tác gốc của trang.

### Bản nháp SOAP có version

`SoapDraftPanel` gọi chuỗi endpoint có version:

1. `POST /ai/soap-drafts` → tạo bản nháp (version 1).
2. `POST /ai/soap-drafts/:id/save` với `version` hiện tại → lưu bản sửa
   (version + 1). Nếu BE trả `422` "Bản nháp đã thay đổi" → phải tải lại.
3. `POST /ai/soap-drafts/:id/approve` → duyệt; BE ghi `therapy_sessions.notes`
   và phát event outbox `soap.approved`.

Bản đã duyệt **không sửa được** ở FE lẫn BE. Nội dung rỗng bị từ chối ở
BE (HTTP 422) — panel hiển thị message tiếng Việt.

### Cấu hình liên quan

FE **không** có biến env cho AI. Các cờ bật/tắt và hạn mức nằm ở BE
(`AI_ASSISTANT_ENABLED`, `AI_ASSISTANT_DISABLED_CAPABILITIES`,
`AI_ASSISTANT_DISABLED_ROLES`, `AI_MONTHLY_BUDGET_VND`) — xem
[README của BE](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/README.md).

> Chi tiết kiến trúc backend, giới hạn chưa xác minh đầy đủ và lịch sử thay
> đổi: [`docs/AI_REDIS.md`](./docs/AI_REDIS.md).

---

## Routes theo role

68 routes tổng cộng. Xem đầy đủ tại `src/app/router.jsx`. Tóm tắt:

### Public marketing (PublicLayout)

`/` `/about` `/contact` `/counselors` `/counselors/:id` `/articles`
`/articles/:id`

### Auth (AuthLayout)

`/login` `/register`

### Client (`/client/*` — RoleGuard + DashboardShell)

`dashboard` `intake` `crisis-support` `counselors` `counselors/:id`
`curriculum` `sessions` `chat` `chat/ai` `chat/:threadId` `mood`
`screening` `exercises` `quiz` `quizzes` `quizzes/:assignmentId`
`articles` `articles/:id` `my-requests` `notifications` `delete-account`

> **Bài tập của client đã đổi sang mô hình nộp tệp.** Trước đây client có
> 2 loại bài song song: bài tự luận (`exercises`) và bài kiểm tra trắc nghiệm
> (`quizzes`) — 2 nguồn dữ liệu, 2 bộ trạng thái, 2 kiểu nộp (gõ đáp án vs
> tải tệp). Nay **chỉ còn 1 loại bài**: tham vấn viên giao *hướng dẫn + hạn
> nộp*, client tải tệp lên và nộp; tham vấn viên chấm và gửi nhận xét; client
> xem lịch sử các lần nộp.
>
> Route cũ `exercises` / `quiz` / `quizzes` / `quizzes/:assignmentId` được
> giữ làm **redirect** về `/client/sessions?tab=mine` (bài tập chỉ hiển thị
> trong khóa học) — không xoá hẳn để link cũ không chết.

### Therapist (`/therapist/*`)

`dashboard` `inbox` `clients` `schedule` `assignments`
`notes` `profile` `chat` `chat/:threadId` `courses` `notifications`
`delete-account`

> **Đã bỏ `quiz-bank`.** Trang giao bài tập (`/therapist/assignments`) nay là
> trang **"Bài tập và phản hồi"** — không còn tab "Ngân hàng câu hỏi", không
> còn luồng soạn câu hỏi trắc nghiệm, cũng không còn bộ lọc/danh sách bài đã
> giao (việc giao bài chuyển vào chương trình của thân chủ).
>
> URL cũ `/therapist/quiz-bank` phải redirect về `/therapist/assignments`
> (**cần cập nhật `src/app/router.jsx`** — hiện vẫn trỏ tới
> `?tab=bank`, vốn không còn tồn tại).

> Quản lý khoá E2E (thiết lập / mở khoá / khôi phục / xoay khoá) nằm NGAY
> TRONG khung chat — nút "Khoá E2E" ở khu vực soạn tin. Các route cũ
> `/therapist/crypto-setup`, `/crypto-recovery`, `/crypto-rotate` tự redirect
> về `/therapist/chat`.

> `/therapist/courses` đã bỏ (Phase 10) — giao khoá học/bài tập
> giờ thực hiện trong session chat qua dialog. URL cũ `/therapist/courses*`
> tự redirect về `/therapist/chat`.

### Supervisor (`/supervisor/*`)

`dashboard` `inbox` `threads` `reports` `clients`

### Admin (`/admin/*`)

`dashboard` `users` `counselors` `courses` `articles`
`faq` `home-videos` `how-it-works` `partners` `testimonials`
`courses-marketing` `crisis-resources` `stats` `library` `alerts`
`sessions` `reports`

> **Đã bỏ `question-bank`** cùng với hệ thống quiz — xem mục "Bài tập:
> mô hình nộp tệp" ở dưới. Route `/admin/question-bank` phải được gỡ khỏi
> `src/app/router.jsx` (**việc này chưa làm**).

### Catch-all

`/404` (NotFoundPage) — mọi URL không match → redirect về đây.

---

## Bài tập: mô hình nộp tệp (thay cho hệ thống quiz)

> **Trạng thái tài liệu:** mô hình này đang được triển khai. Mục này mô tả
> luồng **đích**; các tên file/endpoint cuối cùng cần đối chiếu lại với code
> sau khi nhánh giao bài tập được merge.

### Vì sao bỏ hệ thống quiz

Hệ thống quiz cũ có 3 vấn đề về mặt sản phẩm:

1. **2 nguồn dữ liệu cho 1 khái niệm.** Bài tự luận nằm ở `GET /exercises`,
   bài trắc nghiệm nằm ở `GET /quizzes/assignments`, với 2 bộ enum status
   khác nhau (`assigned|in_progress|submitted|graded` vs
   `assigned|in_progress|completed`). FE phải gộp thủ công
   (`features/exercises/domain/homeworkNormalize.js`) mới hiển thị được.
2. **Client bị ép làm trắc nghiệm.** Bài tập CBT thực tế là *tài liệu* (nhật
   ký suy nghĩ, bảng theo dõi, bài tập về nhà) — nộp bằng file hợp lý hơn
   nhiều so với chọn đáp án.
3. **UI rối.** `ClientExercisesPage` có 4 tab: "Của tôi" / "Thư viện" /
   "Đã nộp" / "Ôn tập nhanh". "Thư viện" là catalog worksheet tĩnh, "Ôn tập
   nhanh" là quiz ngẫu nhiên — cả hai đều lệch với nhu cầu "bài tham vấn
   viên giao cho mình" và làm mất đường dẫn tới bài cần làm.

### Mô hình mới

```
Tham vấn viên                          Client
─────────────                          ──────
Giao bài:                              Mở task list
  • tiêu đề                             • danh sách bài rõ ràng
  • hướng dẫn (instructions)            • mở để đọc hướng dẫn
  • hạn nộp (deadline)                  • tải tệp lên
  • (tuỳ chọn) rubric tiêu chí          • nộp
        │                                      │
        │  POST /exercises                      │
        └──────────────►  BE  ◄────────────────┘
                         │
                         ├── exercise_files       (tệp đính kèm)
                         ├── exercise_versions    (lịch sử lần nộp)
                         └── exercise_rubrics     (tiêu chí chấm)
```

**Vai trò tham vấn viên:**

- **Giao bài** — thực hiện **trong chương trình của thân chủ**: mở
  `/therapist/clients/:clientId/courses/:courseId`, chọn buổi, bấm "Giao bài
  tập". Form gồm: hạn nộp, cho phép nộp trễ, tên bài, hướng dẫn, rubric
  tiêu chí. Bài gắn với **lịch hẹn của buổi** (`sessionId`).
- **Chấm bài** — `/therapist/assignments` giờ là trang **"Bài tập và phản
  hồi"**: hộp thư bài nộp (`SubmissionInbox`) để mở tệp client nộp, chấm
  theo rubric, ghi nhận xét, phát hành (`publish`) hoặc yêu cầu sửa
  (`revision`).

**Vai trò client** (`/client/sessions` → tab "Bài tập"):

- Task list gọn: bài chờ nộp / đã nộp, kèm hạn nộp và trạng thái.
- Mở bài → đọc hướng dẫn → tải tệp → nộp.
- Sau khi nộp: xem điểm, nhận xét và lịch sử các lần nộp (version history).
- Khi tham vấn viên yêu cầu sửa → client nộp lại được (tạo version mới).

### API dùng lại (module `exercises` của BE)

| Endpoint | Mô tả |
| --- | --- |
| `GET /exercises` | Danh sách bài (client chỉ thấy của mình) |
| `POST /exercises` | Tham vấn viên giao bài (`title`, `description`, `dueDate`, `rubric`, `allowLateSubmission`) |
| `POST /exercises/:id/files` | Client tải tệp lên (≤ 50 MB/tệp, ≤ 10 tệp/bài) |
| `GET /exercises/:id/files/:fileId` | Tải tệp (private, `no-store`) |
| `GET /exercises/:id/work` | Workspace: rubric + danh sách tệp + lịch sử version |
| `POST /exercises/:id/work` | Nộp bài (tạo version mới) |
| `PUT /exercises/:id/work/rubric` | Sửa rubric (chỉ khi chưa có bài nộp) |
| `POST /exercises/:id/work/review` | Chấm: `draft` / `publish` / `revision` |
| `POST /exercises/:id/grade` | Chấm kiểu cũ (điểm + feedback) |

> Module `exercises` đã có sẵn toàn bộ phần này trước khi bỏ quiz — vì vậy
> việc chuyển đổi chủ yếu là **xoá đường dẫn quiz** và **làm lại UI**, không
> phải viết lại nghiệp vụ nộp bài từ đầu.

### Component FE liên quan

| File | Vai trò |
| --- | --- |
| `features/curricula/ui/LessonWorksheet.jsx` | Card bài tập cho client: đọc hướng dẫn, soạn, tải tệp, nộp |
| `features/curricula/ui/SubmissionFiles.jsx` | Upload tệp + xem trước tệp riêng tư |
| `features/curricula/ui/SubmissionHistory.jsx` | Lịch sử các lần nộp + nhận xét theo từng version |
| `features/curricula/ui/AssignmentRubricEditor.jsx` | Soạn tiêu chí chấm (therapist) |
| `features/treatment/ui/SubmissionInbox.jsx` | Hộp thư bài nộp để tham vấn viên chấm |
| `features/exercises/domain/homeworkNormalize.js` | Chuẩn hoá bài về 1 shape (bỏ nguồn `quiz` sau khi gỡ) |

---

## Scripts tiện ích

```bash
# ─── Dev & build ─────────────────────────────────────────────
npm run dev              # Vite dev server (port 5173, proxy /api + /chat → :3000)
npm run build            # Production build → dist/
npm run preview          # Preview build tĩnh

# ─── Lint & format ───────────────────────────────────────────
npm run lint             # ESLint
npm run lint:fix         # ESLint --fix
npm run format           # Prettier write toàn bộ src/
npm run format:check     # Prettier check (CI)

# ─── Test ────────────────────────────────────────────────────
npm test                 # Vitest 1 lần (CI mode)
npm run test:watch       # Vitest watch mode (TDD)
npm run test:coverage    # Vitest + coverage (text + html + lcov)

# ─── Images (homepage) ───────────────────────────────────────
npm run images:fetch     # Tải ảnh homepage từ Cloudinary CLI wrapper
npm run images:optimize  # Optimize ảnh về WebP/AVIF
npm run images:setup     # Fetch + optimize (1 lần)

# ─── E2E cũ (theo từng scenario) ────────────────────────────
npm run e2e:install      # Tải Chromium (chạy 1 lần)
npm run e2e              # Chạy tests/e2e/*.spec.js
npm run e2e:headed       # Có cửa sổ trình duyệt

# ─── E2E full-flow (chuẩn doanh nghiệp) ─────────────────────
npm run e2e:full         # Chạy tests/e2e-full-flow/flows/*.spec.js
npm run e2e:full:headed  # Có cửa sổ trình duyệt
npm run e2e:full:ui      # UI mode (xem từng bước, retry, trace)
npm run e2e:full:smoke   # Chỉ chạy 00-smoke.spec.js (< 30s, verify pipeline)
npm run e2e:full:report  # Mở HTML report (Playwright)
```

---

## Cấu hình môi trường

FE dùng **2 file env** (Vite đọc cả hai):

| File | Commit? | Mục đích |
| --- | --- | --- |
| `.env.development` | ✅ Có | Defaults dùng chung. Không chứa secret. |
| `.env.development.local` | ❌ `.gitignore` | Override cá nhân (vd trỏ API khác). |

Env schema validate bằng Zod tại `src/core/config/env.js`. Thiếu biến
bắt buộc → fail ngay lúc startup, không để undefined trượt qua.

Template (xem `.env.development.example` đã commit sẵn):

```bash
# Backend API — phải khớp `API_PREFIX` của BE (mặc định `/api/v1`).
# BE mount toàn bộ route dưới `/api/v1`, KHÔNG phải `/api`.
VITE_API_URL=http://localhost:3000/api/v1
VITE_API_BASE_URL=http://localhost:3000/api/v1   # alias cũ — giữ để tương thích script/tooling
VITE_APP_NAME=CBT Portal

# Cloudinary (phải khớp CLOUDINARY_CLOUD_NAME trong api-cbt-portal-client/.env)
VITE_CLOUDINARY_CLOUD_NAME=replace_with_your_cloudinary_cloud_name

# Firebase (optional, hiện không dùng — để trống nếu không cần)
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
```

> **Vite không tự reload env** khi đổi file. Phải restart `npm run dev`.

### Vite proxy

`vite.config.js` setup sẵn 2 proxy:

- `/api/*` → `http://localhost:3000` (REST).
- `/chat` → `http://localhost:3000` (WebSocket — `ws: true`).

Mục tiêu: E2E test chạy 1 origin duy nhất (FE ở 5173), tránh đụng CORS.
Override target bằng `VITE_API_PROXY_TARGET`:

```bash
VITE_API_PROXY_TARGET=http://192.168.1.50:3000 npm run dev
```

### Vite alias

Toàn app dùng alias `@` → `src/` (xem `jsconfig.json` + `vite.config.js`):

```javascript
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { sessionRepository } from '@/features/session'
```

---

## Mock JSON & Cloudinary

### Cloudinary (media storage)

Toàn bộ upload ảnh (avatar, article, course) dùng Cloudinary. Cấu hình:

1. Tạo account tại <https://cloudinary.com>.
2. Vào Dashboard → copy `Cloud Name`, `API Key`, `API Secret`.
3. Đặt `VITE_CLOUDINARY_CLOUD_NAME` trong FE `.env.development` (chỉ cần
   cloud name cho URL builder).
4. `API Key` / `API Secret` đặt ở **BE** `.env` (`CLOUDINARY_API_KEY` /
   `CLOUDINARY_API_SECRET`) — **KHÔNG commit**, KHÔNG đặt ở FE.
5. Upload thử:

   ```powershell
   curl -X POST http://localhost:3000/api/v1/uploads `
     -H "Cookie: <session cookie>" `
     -F "file=@./some-image.jpg" `
     -F "folder=mind-portal/test"
   ```

### Mock JSON data (seed cho matching/EPIC 1)

> ⚠️ **Đã xoá (2026-10-20).** Thư mục `public/_legacy/data/` cùng toàn bộ
> template `public/assets/`, `public/css/`, `public/js/` đã bị xoá khỏi
> FE — không còn mục nào trong `src/` tham chiếu tới sau khi FE hoàn tất
> tích hợp API.
>
> Mock JSON giờ nằm **duy nhất trong repo BE** tại
> `api-cbt-portal-client/src/database/seeds/fixtures/data/` (21 file JSON).
> Script BE `src/database/seeds/run-seeds.ts` đọc từ đó qua đường dẫn
> filesystem local — **không** cần FE, 2 repo cũng không bắt buộc phải
> nằm cạnh nhau để seed.
>
> Muốn cập nhật mock: sửa JSON trong `seeds/fixtures/data/` của BE, **không**
> đụng vào repo FE.
>
> 2 fixture `question-bank.json` + `quiz-assignments.json` thuộc hệ thống quiz
> cũ — sẽ bị gỡ cùng các bảng `quizzes` / `quiz_questions` /
> `quiz_assignments` khi việc gỡ quiz hoàn tất.

Khi muốn chạy FE với mock data thuần (không cần BE), đặt
`VITE_USE_MOCK=true` — FE tự fallback về `useMock*Repository` trong các
feature (xem `src/features/<feature>/data/`).

### Homepage images (tools/)

```bash
npm run images:fetch     # tải ảnh từ Cloudinary về public/
npm run images:optimize  # convert sang WebP/AVIF
```

---

## E2E test (Playwright)

FE có 2 bộ E2E:

### Bộ cũ — `tests/e2e/` (theo từng scenario)

- `01-auth-and-status.spec.js` — login + role check.
- `02-client-chat.spec.js` — client chat flow.
- `03-client-matching.spec.js` — matching + intake.
- `04-submission-ai.spec.js` — submission AI.
- `05-soap-draft.spec.js` — SOAP draft.
- `zz-debug-chat.spec.js` — debug helper.

> `06-quiz-ai.spec.js` đã xoá cùng hệ thống quiz.

```bash
npm run e2e:install   # 1 lần
npm run e2e
```

### Bộ full-flow — `tests/e2e-full-flow/` (chuẩn doanh nghiệp)

Tự động reset DB qua `sqlcmd` ở `globalSetup`, dùng Page Object Model,
chụp screenshot mỗi bước quan trọng (full-page). Xem chi tiết tại
[`tests/e2e-full-flow/README.md`](./tests/e2e-full-flow/README.md).

Cấu hình `playwright.config.js`:

- `baseURL: http://localhost:5173` (đi qua Vite proxy → BE :3000).
- `globalSetup` chạy 1 lần → reset DB qua `sqlcmd` (WSL).
- 1 worker (`fullyParallel: false`) — tránh 2 test cùng register đè nhau.
- `maxFailures: 1` khi `CI=1` — fail-fast.
- Timeout 5 phút / file test, 10s / expect.
- Locale `vi-VN`, timezone `Asia/Ho_Chi_Minh`.
- Trace + video retain-on-failure, screenshot only-on-failure.
- Report: HTML (`tests/e2e-full-flow/artifacts/html-report`) + JSON.

```bash
# Smoke (verify pipeline trước)
npm run e2e:full:smoke

# Full happy path
npm run e2e:full
npm run e2e:full:headed   # debug
npm run e2e:full:ui       # UI mode

# Mở report
npm run e2e:full:report
```

Yêu cầu: BE đang chạy ở `:3000`, MSSQL ở `:1434`, Redis ở `:6380`, FE ở
`:5173`. Xem `tests/e2e-full-flow/README.md` để biết troubleshooting.

---

## Phạm vi giai đoạn hiện tại

**Đã hoàn thành**:

- **EPIC 0**: Setup + scaffold (auth, session feature mẫu).
- **EPIC 1**: AI Matching + Onboarding — xem [`docs/MATCHING.md`](./docs/MATCHING.md).
  - Onboarding 2-step (Demographics + PHQ-9).
  - Weighted scoring algorithm (5 factors) chạy trên FE (mock).
  - Recommendations page với risk flag detection (câu 9 PHQ-9).
  - 4 therapist profiles seed, sort theo match score 0-100.
- **EPIC 2-6** (xem admin/therapist/client pages ở trên): chat realtime,
  handouts, AI suggestions, schedule, treatments, exercises,
  crisis resources, audit, dashboard metrics.
- **Phase 7**: Connection-requests flow + chat inbox riêng
  cho client/therapist.
- **Phase 8**: E2E chat encryption (thiết lập / mở khoá / khôi phục / xoay khoá trong khung chat).
- **Phase 9**: Notification preferences + in-app/email/web-push.
- **Phase 10**: Account deletion + retention archive.
- **Bài tập nộp tệp** (đang triển khai): gỡ hệ thống quiz, giao bài chỉ còn
  *hướng dẫn + hạn nộp*, client nộp bằng tệp, tham vấn viên chấm theo
  rubric, client xem lịch sử các lần nộp — xem mục
  ["Bài tập: mô hình nộp tệp"](#bài-tập-mô-hình-nộp-tệp-thay-cho-hệ-thống-quiz).

**Đang MOCK và cần implement tiếp** (tùy thuộc backend state):

- `analyzeMessageUseCase` (AI/NLP thật).
- `AiSuggestionPanel` đang render mock data.
- `matchingRepository.submitIntake` / `getRecommendations` — hiện mock
  trên FE; khi BE thật sẵn sàng thì tự chuyển sang real API (env
  `VITE_USE_MOCK` đã bỏ).

**Roadmap tiếp theo** (xem TODO comment trong từng file):

- Tối ưu UX cho crisis-support flow.
- Polish admin dashboard với metrics thật.
- I18n (chuẩn bị song ngữ Anh/Việt).

---

## Troubleshooting

### Vite dev server chậm

Nguyên nhân phổ biến:

1. **WSL mount qua `/mnt/d/`** — tốc độ I/O chậm hơn filesystem gốc
   của WSL. Nếu dev trên WSL, khuyến nghị clone project vào
   `~/projects/` trong WSL hoặc copy `node_modules` ra WSL home.
2. **Antivirus Windows** quét file `.js` qua WSL — tạm tắt cho thư
   mục project.
3. **`@tailwindcss/vite` cache** — xoá `node_modules/.vite/` rồi restart.

### E2E fail: "BE không phản hồi tại :3000 sau 30s"

→ BE chưa chạy. Khởi động:

```powershell
cd D:\Sources\ai-cbt-mental-health\api-cbt-portal-client
npm run dev
```

### E2E fail: "MSSQL container không sẵn sàng"

→ Container `cbt-mssql` chưa lên hoặc crash:

```powershell
docker ps -a | Select-String cbt-mssql
docker logs cbt-mssql
docker compose -f D:\Sources\ai-cbt-mental-health\api-cbt-portal-client\docker\docker-compose.infra.yml up -d mssql
```

### WebSocket không kết nối (chat realtime)

- Kiểm tra `CORS_ORIGINS` ở BE đã chứa `http://localhost:5173`.
- Kiểm tra Vite proxy `/chat` có `ws: true` (xem `vite.config.js`).

### `zod` reject email có TLD < 3 ký tự (Zod 4)

Dùng email format `name@domain.com` trong factory test. TLD 1-2 ký tự
(`.io`, `.ai`) có thể pass, `.c`, `.vn` tùy rule. Xem
`tests/e2e-full-flow/fixtures/user.factory.js` để biết pattern đang dùng.

### Browser không load (loopback isolation)

Nếu Vite/BE chạy trong WSL và chỉ listen WSL loopback, browser trong
WSL sẽ truy cập được. Nếu browser là Windows Edge/Chrome mà Vite chạy
trên Windows host → cũng OK. **Vấn đề xảy ra khi trộn**: Vite WSL +
browser Windows (hoặc ngược lại). Fix bằng cách chạy cả 2 cùng phía.

### Lint warning về `cn` import

Một số file generate trực tiếp `from "cn"`, một số qua `@/lib/utils`.
Cả hai OK. KHÔNG tự sửa import path trong file shadcn-generated.

---

## Tài liệu liên quan

- **Repo liên quan**:
  - [Backend API (api-cbt-portal-client)](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/README.md)
    → repo này chứa Express 5 + TypeORM + MS SQL Server, cung cấp REST + Socket.IO mà FE này gọi.
  - [OpenAPI spec](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/src/docs/openapi.ts)
    → sinh Swagger UI tại `/api/docs` của BE.
  - [docker-compose.infra.yml](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/docker/docker-compose.infra.yml)
    → stack MSSQL + Redis dev.
- **Tài liệu nội bộ repo này**:
  - [`tests/e2e-full-flow/README.md`](./tests/e2e-full-flow/README.md) —
    E2E full-flow.
  - [`docs/AI_REDIS.md`](./docs/AI_REDIS.md) — Trợ lý AI + Redis phía frontend:
    mapping 4 vai trò, `ContextAssistant`, `SoapDraftPanel`,
    `ScheduleAssistant`, trạng thái trả về, giới hạn chưa xác minh đầy đủ.
  - [`docs/MATCHING.md`](./docs/MATCHING.md) — Thuật toán AI matching.
  - [`docs/CHAT_SEARCH.md`](./docs/CHAT_SEARCH.md) — Tìm kiếm trong hộp thư chat
    (`/client/chat`): khớp theo biệt danh / mã định danh / tin nhắn cũ, nhãn
    kết quả, tìm trong tin nhắn mã hoá và hành vi khi vault bị khoá.
  - [`docs/CHANGELOG.md`](./docs/CHANGELOG.md) — Lịch sử thay đổi (Keep a
    Changelog 1.1.0).
  - [`docs/REPOSITORY.md`](./docs/REPOSITORY.md) — cấu trúc mono-repo và
    cách trỏ link giữa các repo.
- **Rule workspace** (chỉ có ở local, không push GitHub):
  - `.cursor/rules/ps-tools.mdc` — rule dùng CLI tool.

> **Mỗi sub-folder là 1 repo Git riêng biệt** (xem
> [`docs/REPOSITORY.md`](./docs/REPOSITORY.md)). Vì vậy mọi link tới
> repo khác dùng URL GitHub tuyệt đối, không dùng `../...` (sẽ vỡ trên
> GitHub UI).
