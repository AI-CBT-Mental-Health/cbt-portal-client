# CBT Portal Client

Client React cho hệ thống hỗ trợ tư vấn sức khỏe tâm thần theo liệu pháp Nhận thức - Hành vi (CBT).

## Stack

- **React 19** + **Vite 8** (JavaScript + JSDoc)
- **Build**: Vite plugin chính thức `@tailwindcss/vite` (Tailwind v4, CSS-first config — không dùng PostCSS)
- **Routing**: react-router-dom 7 (data routers)
- **Server state**: TanStack Query
- **Client state**: Zustand (persist localStorage)
- **Forms**: react-hook-form + Zod
- **HTTP**: axios (instance duy nhất tại `src/core/http`)
- **UI**: shadcn/ui (Radix base, preset Nova + Geist font — generate qua CLI chính thức, KHÔNG tự viết tay)
- **Icons**: lucide-react
- **Date**: dayjs

## Tooling — sử dụng CLI chính thức

```bash
# Khởi tạo shadcn cho project Vite (chạy 1 lần)
npx shadcn@latest init --template vite --base radix --preset nova --yes --force --silent

# Thêm component mới (chạy khi cần)
npx shadcn@latest add <component-name> --yes --silent --overwrite
# Ví dụ:
npx shadcn@latest add toast sonner dropdown-menu --yes --silent --overwrite
```

Sau khi `init`, file `components.json` được sinh ra với alias chuẩn:

- `components` → `@/components` (thư mục `src/components/`)
- `utils` → `@/lib/utils` (thư mục `src/lib/`)
- `ui` → `@/components/ui` (thư mục `src/components/ui/`)

> **Quy ước team**: KHÔNG tự sửa code trong `src/components/ui/*.jsx` — sửa = phải regenerate bằng CLI hoặc đẩy lên upstream shadcn. Ngoại lệ: các file `*.variants.js` được tách riêng (xem dưới) để fix rule `react-refresh/only-export-components`.

### Quy ước cụ thể của preset Nova (2026)

Preset shadcn Nova 2026 sinh code theo 3 điểm khác so với preset cũ — phải biết để debug:

1. **Helper `cn` đến từ package `cn` trên npm** (do chính shadcn-ui publish), KHÔNG phải `clsx + tailwind-merge` tự build. `src/lib/utils.js` chỉ re-export:
   ```javascript
   export { cn } from "cn"
   ```
   → Một số file generate sẽ import trực tiếp `from "cn"` (card, label, dialog, textarea, dropdown-menu, input). Một số khác (button, badge) import qua `@/lib/utils`. Cả hai đều OK, đều đến cùng 1 implementation.

2. **Animation plugin là `tw-animate-css`** thay cho `tailwindcss-animate` (compat Tailwind v4). Đã import trong `src/index.css`.

3. **`@radix-ui/*` được thay bằng umbrella package `radix-ui`** (vd: `import { Slot } from 'radix-ui'` thay vì `from '@radix-ui/react-slot'`). Tương tự cách Tailwind gộp các utility — không có breaking change gì với shadcn components.

**Khi nào cần regenerate thủ công:**
- Upgrade shadcn → chạy lại `npx shadcn@latest add` cho từng component cần update.
- Thêm component mới → `npx shadcn@latest add <name>`.
- KHÔNG sửa tay các file trong `src/components/ui/**` (trừ `*.variants.js` đã được re-tách thủ công).

## Kiến trúc

```
src/
├── app/                    # Provider tree + router
│   ├── App.jsx
│   ├── router.jsx          # Khai báo 2 nhánh layout: AuthLayout + AppShell
│   └── providers/          # QueryProvider, toastStore, ToastContainer
│
├── core/                   # Cross-cutting concerns (không thuộc feature nào)
│   ├── http/               # httpClient (axios) + apiError
│   ├── config/             # env (zod-validated)
│   └── errors/             # ErrorBoundary
│
├── components/             # shadcn/ui primitives (auto-generated)
│   └── ui/                 # button, input, textarea, card, dialog, dropdown-menu, label, badge (+ *.variants.js)
│
├── lib/                    # utils thuần (cn helper, ...)
│
├── shared/                 # UI/dto dùng chung nhiều feature
│   ├── components/         # AppShell, AuthLayout, RoleGuard, LoadingScreen
│   ├── hooks/              # useDebouncedValue
│   └── constants/          # roles
│
├── stores/                 # Global Zustand stores
│   ├── useAuthStore.js     # persist localStorage
│   └── useUIStore.js
│
├── features/               # MỖI FEATURE = domain + data + ui
│   ├── auth/               # login, register, session
│   ├── session/            # FEATURE MẪU — đầy đủ pattern
│   └── matching/           # EPIC 1 — AI therapist matching + onboarding (PHQ-9)
│
├── pages/                  # Route-level pages (compose features)
│   ├── HomePage.jsx
│   ├── NotFoundPage.jsx
│   ├── user/
│   └── therapist/
│
├── main.jsx
└── index.css               # @import "tailwindcss";
```

### Layout routing — TẠI SAO CÓ 2 LAYOUT

`src/app/router.jsx` chia làm **2 nhánh layout** với vai trò khác nhau:

| Layout | File | Route | Mục đích |
| --- | --- | --- | --- |
| **AuthLayout** | `src/shared/components/AuthLayout.jsx` | `/login`, `/register` | Trang public: không header user, không redirect về `/login` khi chưa auth. |
| **AppShell** | `src/shared/components/AppShell.jsx` | Mọi route còn lại (`/`, `/user/*`, `/therapist`, ...) | Có header + auth check (redirect `/login` nếu chưa auth) + `<RoleGuard>`. |

**Tại sao phải tách?** Trước đây `/register` nằm trong `AppShell`, nên khi chưa auth → AppShell redirect mọi route về `/login`, làm người dùng không vào được trang đăng ký. AuthLayout giải quyết đúng bằng cách không có redirect. Xem lịch sử commit nếu cần.

> Khi thêm route mới, **luôn tự hỏi**: trang này cần header user không? Cần check auth không? → Chọn đúng nhánh.

### Quy tắc vàng

1. **Domain layer** (`features/<feature>/domain/`) KHÔNG import React/axios. Chỉ typedef + use-case thuần.
2. **Data layer** (`features/<feature>/data/repository.js`) là cổng DUY NHẤT gọi `httpClient`. Component không gọi trực tiếp.
3. **Queries/mutations** (`features/<feature>/data/<feature>Queries.js`) wrap TanStack Query, có query keys + invalidation.
4. **UI layer** (`features/<feature>/ui/`) chỉ compose components + gọi hooks từ data layer.
5. **State server** (TanStack Query) **tách bạch** với **state client** (Zustand).
6. **Không tự viết shadcn UI primitive** — luôn dùng CLI `npx shadcn@latest add`. Tách `*.variants.js` nếu cần dùng `cva` ở nơi khác.
7. **Alias chuẩn shadcn** (`@/components`, `@/lib/utils`) — KHÔNG đổi thành `@/core/ui` hay tương tự để plugin/AI agent/tooling vẫn hiểu được.
8. **Chọn đúng layout khi thêm route**: public/auth → `<AuthLayout>`; cần header + auth check → `<AppShell>`. Xem bảng ở trên.

### Pattern feature mẫu (xem `features/session/`)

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

Onboarding 2 bước (Demographics → PHQ-9) → submit → recommendations page hiển thị therapist cards sort theo match score.

```
features/matching/
├── domain/
│   ├── matching.js                 # JSDoc typedefs + PHQ9_QUESTIONS, SEVERITY_LABELS
│   ├── matchingSchemas.js          # Zod schemas
│   ├── matchingScoring.js          # Pure: weighted 5-factor scoring
│   └── validateIntakeUseCase.js
├── data/
│   ├── matchingRepository.js       # Mock + http switch (VITE_USE_MOCK)
│   └── matchingQueries.js          # useSubmitIntakeMutation, useRecommendationsQuery
├── ui/
│   ├── pages/                      # MatchingIntakePage, TherapistRecommendationsPage
│   └── components/                 # DemographicsForm, Phq9Questionnaire, TherapistMatchCard, MatchScoreBadge
└── index.js
```

**Mock mode**: `VITE_USE_MOCK=true` (mặc định) → dùng seed 4 therapist + setTimeout giả lập. Khi BE thật → set `false`, không sửa code.

**Thuật toán**: Weighted sum 5 yếu tố — specialty (40%) + experience (25%) + age (15%) + gender (10%) + rating (10%). Chi tiết tại [docs/MATCHING.md](./docs/MATCHING.md).

**Routes** (cả hai wrap `<RoleGuard role={ROLE_USER}>`):

- `/match/intake` → `MatchingIntakePage`
- `/match/recommendations` → `TherapistRecommendationsPage`

## Scripts

```bash
npm run dev           # Vite dev server (port 5173)
npm run build         # Production build
npm run preview       # Preview build
npm run lint          # ESLint
npm run lint:fix      # ESLint với --fix
npm run format        # Prettier write toàn bộ src/
npm run format:check  # Prettier check (dùng trong CI)
```

## Semantic Versioning

Dự án theo [Semantic Versioning 2.0.0](https://semver.org/): `MAJOR.MINOR.PATCH`.

- **MAJOR**: breaking change (API thay đổi, route xoá, schema BFF đổi).
- **MINOR**: thêm feature mới (route mới, query mới, page mới) nhưng tương thích ngược.
- **PATCH**: bugfix, refactor nội bộ, doc update, dependency bump.

Giai đoạn hiện tại (`0.x.y`): có thể bump MINOR cho breaking change nhỏ. Từ `1.0.0` trở đi tuân thủ nghiêm.

Mọi thay đổi đáng chú ý phải vào [CHANGELOG.md](./docs/CHANGELOG.md) (Keep a Changelog 1.1.0).

## Cấu hình

Copy `.env.example` thành `.env` và điền base URL cho backend:

```bash
cp .env.example .env
```

## Path alias

Toàn app dùng alias `@` → `src/`:

```javascript
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/useAuthStore'
import { sessionRepository } from '@/features/session'
```

## Phạm vi giai đoạn hiện tại

**Đã hoàn thành**:

- ✅ **EPIC 0**: Setup + scaffold (auth, session feature mẫu).
- ✅ **EPIC 1**: AI Matching + Onboarding — xem [docs/MATCHING.md](./docs/MATCHING.md).
  - Onboarding 2-step (Demographics + PHQ-9).
  - Weighted scoring algorithm (5 factors) chạy trên FE (mock).
  - Recommendations page với risk flag detection (câu 9 PHQ-9).
  - 4 therapist profiles seed, sort theo match score 0-100.

**Đang là MOCK và cần implement tiếp**:

- `analyzeMessageUseCase` (AI/NLP thật).
- `sessionRepository` endpoints (cần backend thật).
- `AiSuggestionPanel` đang render mock data.
- `matchingRepository.submitIntake` / `getRecommendations` — hiện mock trên FE; khi BE thật sẵn sàng chỉ cần set `VITE_USE_MOCK=false`.

**Roadmap tiếp theo**:

- EPIC 2: Anonymous chat, AI Insights, Quick Replies.
- EPIC 3: Lesson library, Timeline, Drag & drop.
- EPIC 4: Feedback loop.
- EPIC 5: Admin dashboard.

Xem các TODO comment trong từng file để biết điểm cần tiếp tục.
