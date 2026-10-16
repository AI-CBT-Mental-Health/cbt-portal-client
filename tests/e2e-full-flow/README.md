# E2E Full-Flow Test Suite (Playwright)

Bộ E2E test **chuẩn doanh nghiệp** test full flow của ứng dụng CBT Portal —
từ đăng ký user mới qua UI (KHÔNG seed), trải qua PHQ-9 screening, tìm
counselor, gửi yêu cầu kết nối, chat real-time, đến AI chat. Mỗi bước
đều chụp ảnh full-page để làm tư liệu quay video demo.

## Tổng quan kiến trúc

```
tests/e2e-full-flow/
├── helpers/
│   ├── global-setup.js          # Reset DB qua WSL sqlcmd trước toàn bộ test
│   ├── screenshot.js            # Chụp ảnh có tổ chức (artifacts/screenshots/)
│   ├── api.js                   # Wrapper cho BE API + CSRF token
│   └── auth.js                  # registerUser / loginUser / logout
│
├── pages/                       # Page Object Models (POM)
│   ├── base.page.js             # Class cha
│   ├── register.page.js
│   ├── login.page.js
│   ├── client-intake.page.js
│   ├── client-counselors.page.js
│   ├── counselor-detail.page.js
│   ├── request-connection-modal.page.js
│   ├── chat-thread.page.js
│   ├── therapist-inbox.page.js
│   ├── admin-counselors.page.js
│   └── dashboard.page.js
│
├── fixtures/
│   ├── index.js                 # Custom Playwright fixtures (POM auto-inject)
│   └── user.factory.js          # Sinh email/password unique
│
├── flows/                       # Test specs
│   ├── 00-smoke.spec.js         # Smoke test < 30s (chạy đầu để verify pipeline)
│   └── 01-full-flow.spec.js     # Full happy path: client + counselor + AI
│
└── artifacts/                   # Output (KHÔNG commit)
    ├── screenshots/             # Ảnh full-page theo từng bước
    ├── html-report/             # HTML report
    ├── test-results.json        # JSON report
    └── <test-name>/             # Trace + video của từng test fail
```

## Cách chạy

### Yêu cầu môi trường

| Tool | Phiên bản | Vai trò |
|------|-----------|---------|
| Node | 24.x | Chạy Playwright + browser |
| Docker Desktop | latest | MSSQL + Redis containers |
| WSL Ubuntu | 22+ | Chạy `sqlcmd` reset DB |
| Playwright Chromium | 1.64+ | Browser thật (Linux binary) |

### Setup 1 lần

```bash
# 1. Cài browser binary (chromium) — cần thiết vì Vite 8 chỉ có binding Windows
cd cbt-portal-client
npx playwright install chromium

# 2. Verify stack live (BE 3000, FE 5173, MSSQL 1437, Redis 6380)
curl -s http://localhost:3000/api/v1/health
curl -s http://localhost:5173/
```

### Chạy smoke test trước (verify pipeline)

```bash
npm run e2e:full:smoke
```

Nếu smoke pass → tiếp tục full-flow. Nếu fail → fix trước (thường là
DB chưa ready hoặc port sai).

### Chạy full flow

```bash
# Headless (CI mode)
npm run e2e:full

# Có cửa sổ trình duyệt (debug)
npm run e2e:full:headed

# UI mode (xem từng bước, retry, trace)
npm run e2e:full:ui
```

### Xem report sau khi chạy

```bash
npm run e2e:full:report
# → mở browser tới file:// report HTML
```

## Cách hoạt động

### 1. Reset DB (globalSetup)

Trước toàn bộ test, file `helpers/global-setup.js` chạy:

1. Đợi FE (port 5173) + BE (port 3000) live.
2. Đợi MSSQL container ready (cold start 30-60s).
3. Drop + recreate database `cbt_portal` qua `sqlcmd` (WSL).
4. Chạy `npm run migration:run` để tạo schema.

→ Mỗi lần chạy = bắt đầu từ DB sạch, không phụ thuộc state cũ.

### 2. Page Object Model

Mỗi page = 1 class trong `pages/`. Test chỉ gọi method, không đụng selector
→ khi UI đổi chỉ sửa 1 chỗ duy nhất.

```js
// Trong test
await intakePage.goto()
await intakePage.acceptConsent()
await intakePage.answerPhq9([1, 1, 1, 1, 1, 1, 1, 1, 0])
await intakePage.finish()
```

```js
// Trong POM
async answerPhq9(scores) {
  for (let i = 0; i < 9; i++) {
    const label = PHQ9_OPTIONS[scores[i]].label
    await this.page.getByRole('button', { name: new RegExp(`^${label}$`) }).nth(i).click()
  }
}
```

### 3. Screenshot mỗi bước quan trọng

Function `stepShot(page, flowName, stepName)` lưu ảnh vào
`artifacts/screenshots/<flow>/<step>.png`. Mỗi ảnh full-page → đủ làm
tư liệu cắt ghép video.

### 4. Screenshot khi fail + trace

Trong `playwright.config.js`:
- `screenshot: 'only-on-failure'` — chụp ảnh tự động khi test fail.
- `video: 'retain-on-failure'` — giữ video trace.
- `trace: 'retain-on-failure'` — giữ Playwright trace (mở bằng `npx playwright show-trace`).

## Conventions

### Test file

- Đặt tên `NN-<flow>.spec.js` với `NN` là số thứ tự chạy.
- `test.describe.serial(...)` cho flow phải chạy tuần tự.
- `test.setTimeout(ms)` cho flow dài.

### POM file

- Class name = `<PageName>Page`.
- Method `goto()` navigate tới URL.
- Method `expectLoaded()` verify page render.
- Method khác = 1 user action (vd: `fillPhq9`, `submitRequest`).
- Locator ưu tiên `getByRole` / `getByLabel` (accessibility-first).

### Selector

```js
// ✅ TỐT — accessible + i18n-friendly
page.getByRole('button', { name: /Đăng ký/i })
page.getByLabel('Email')
page.getByText(/Tổng hợp/)

// ⚠️ CHẤP NHẬN — dùng khi không có role/label rõ ràng
page.locator('#intake-description')
page.locator('button[title="Gửi"]')

// ❌ TRÁNH — brittle, vỡ khi redesign
page.locator('.css-abc123')
page.locator('div > div > div:nth-child(3) > button')
```

## Mở rộng

### Thêm flow mới

1. Tạo `flows/02-<tên>.spec.js`.
2. Import fixture từ `fixtures/index.js` (auto inject POM).
3. Chia nhỏ describe theo role.
4. Thêm `stepShot()` cho mỗi bước quan trọng.

### Thêm POM mới

1. Tạo `pages/<tên>.page.js` extending `BasePage`.
2. Export class.
3. Thêm vào `fixtures/index.js` để auto-inject.
4. Test sử dụng qua destructuring: `test('...', async ({ newPage }) => { ... })`.

### Custom assertion

Dùng Playwright `expect` mở rộng:
```js
import { expect } from '@playwright/test'

await expect(page.locator('text=PHQ-9: 8/27')).toBeVisible()
await expect(page).toHaveURL(/\/client\/counselors/)
```

## Troubleshooting

### Test fail: "BE không phản hồi tại ... sau 30s"

→ BE chưa chạy. Khởi động:
```bash
cd /mnt/d/Sources/ai-cbt-mental-health/api-cbt-portal-client
npm run dev
```

### Test fail: "MSSQL container không sẵn sàng"

→ Container `cbt-mssql` chưa lên hoặc crash:
```bash
docker ps -a | grep cbt-mssql
docker logs cbt-mssql
docker compose -f docker/docker-compose.yml up -d mssql
```

### Test fail: "Danh sách counselor trống"

→ BE chưa tự tạo `counselor_profiles` khi therapist đăng ký qua UI.
Cần seed counselor profile thủ công (qua SQL hoặc admin) HOẶC sửa BE
để tự tạo profile mặc định khi register therapist.

### Test fail với zod email validation

→ Zod 4 reject email có TLD < 3 ký tự. Dùng email format `name@domain.com`
trong `user.factory.js`.

### Browser không load (loopback isolation)

Nếu Vite/BE chạy trong WSL và chỉ listen WSL loopback, browser trong
WSL sẽ truy cập được. Nếu browser là Windows Edge/Chrome mà Vite chạy
Windows host → cũng OK. Vấn đề xảy ra khi **trộn**: Vite WSL + browser
Windows (hoặc ngược lại). Fix bằng cách chạy cả 2 cùng phía.

## Tài liệu liên quan

- `docs/DEMO_VIDEO_PLAN.md` — kế hoạch quay video demo end-to-end.
- `playwright.config.js` — cấu hình test runner.
- `tests/e2e/` — bộ test E2E cũ (đặc thù từng scenario).
