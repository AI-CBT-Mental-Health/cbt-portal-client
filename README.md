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

## Kiến trúc

```
src/
├── app/                    # Provider tree + router
│   ├── App.jsx
│   ├── router.jsx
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
│   ├── components/         # AppShell, RoleGuard, LoadingScreen
│   ├── hooks/              # useDebouncedValue
│   └── constants/          # roles
│
├── stores/                 # Global Zustand stores
│   ├── useAuthStore.js     # persist localStorage
│   └── useUIStore.js
│
├── features/               # MỖI FEATURE = domain + data + ui
│   ├── auth/               # login, register, session
│   └── session/            # FEATURE MẪU — đầy đủ pattern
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

### Quy tắc vàng

1. **Domain layer** (`features/<feature>/domain/`) KHÔNG import React/axios. Chỉ typedef + use-case thuần.
2. **Data layer** (`features/<feature>/data/repository.js`) là cổng DUY NHẤT gọi `httpClient`. Component không gọi trực tiếp.
3. **Queries/mutations** (`features/<feature>/data/<feature>Queries.js`) wrap TanStack Query, có query keys + invalidation.
4. **UI layer** (`features/<feature>/ui/`) chỉ compose components + gọi hooks từ data layer.
5. **State server** (TanStack Query) **tách bạch** với **state client** (Zustand).
6. **Không tự viết shadcn UI primitive** — luôn dùng CLI `npx shadcn@latest add`. Tách `*.variants.js` nếu cần dùng `cva` ở nơi khác.
7. **Alias chuẩn shadcn** (`@/components`, `@/lib/utils`) — KHÔNG đổi thành `@/core/ui` hay tương tự để plugin/AI agent/tooling vẫn hiểu được.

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

## Scripts

```bash
npm run dev       # Vite dev server (port 5173)
npm run build     # Production build
npm run preview   # Preview build
npm run lint      # ESLint
```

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

Đây là **setup + scaffold**. Các phần đang là MOCK và cần implement tiếp:

- `analyzeMessageUseCase` (AI/NLP thật).
- `sessionRepository` endpoints (cần backend thật).
- `AiSuggestionPanel` đang render mock data.

Xem các TODO comment trong từng file để biết điểm cần tiếp tục.
