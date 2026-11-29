# AI & Redis — chuyên đề frontend

**Cập nhật:** 2026-11-28
**Phạm vi:** `cbt-portal-client` (SPA React 19 + Vite)
**Bổ sung cho:** [`../README.md`](../README.md) — tổng quan repo FE

Tài liệu này mô tả **hiện trạng phía frontend** của nhánh AI + Redis: trợ lý
AI theo ngữ cảnh cho bốn vai trò, bản nháp SOAP có version, đề xuất lịch bằng
tiếng Việt, và cách FE xử lý khi AI lỗi / hết quota.

> **Cốt lõi**: FE **không** gọi provider AI trực tiếp. Mọi lời gọi đi qua
> BE (`/api/v1/ai/*`) để giữ secret, audit, quota và kiểm soát quyền ở server.
> Chi tiết backend: [AI & Redis — backend](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/docs/AI_REDIS.md).

---

## Mục lục

- [Kiến trúc phía FE](#kiến-trúc-phía-fe)
- [Trợ lý AI theo ngữ cảnh](#trợ-lý-ai-theo-ngữ-cảnh)
- [Mapping capability theo vai trò](#mapping-capability-theo-vai-trò)
- [Xử lý trạng thái AI](#xử-lý-trạng-thái-ai)
- [Bản nháp SOAP có version](#bản-nháp-soap-có-version)
- [Đề xuất lịch bằng tiếng Việt](#đề-xuất-lịch-bằng-tiếng-việt)
- [Endpoint AI trực tiếp](#endpoint-ai-trực-tiếp)
- [Cấu hình](#cấu-hình)
- [Kiểm thử](#kiểm-thử)
- [Giới hạn đã biết / chưa xác minh đầy đủ](#giới-hạn-đã-biết--chưa-xác-minh-đầy-đủ)

---

## Kiến trúc phía FE

```
┌───────────────────────────────────────────────────────────────┐
│  Pages (compose)                                             │
│  ClientDashboard · ClientMood · ClientScreening              │
│  TherapistDashboard · TherapistNotes · TherapyLearning       │
│  SupervisorDashboard · SupervisorQueue · SupervisorThreads   │
│  AdminReports                                                │
└───────────────────────────────┬───────────────────────────────┘
                                │
┌───────────────────────────────▼───────────────────────────────┐
│  features/ai/ui/                                              │
│  ├─ ContextAssistant.jsx   ← panel dùng chung cho 4 vai trò   │
│  └─ SoapDraftPanel.jsx     ← soạn / lưu / duyệt / lịch sử     │
│  features/schedule/ui/                                       │
│  └─ ScheduleAssistant.jsx  ← đề xuất lịch tiếng Việt           │
└───────────────────────────────┬───────────────────────────────┘
                                │
┌───────────────────────────────▼───────────────────────────────┐
│  core/ai/aiClient.js   ← wrapper gọi BE, trả null khi fail      │
│  core/http/httpClient.js (httpClient · apiFetch)              │
│  features/ai/data/useAi.js  ← hook TanStack Query             │
└───────────────────────────────┬───────────────────────────────┘
                                │ REST /api/v1/ai/*
                                ▼
                    ┌──────────────────────────┐
                    │  BE — api-cbt-portal-client │
                    └──────────────────────────┘
```

| File | Vai trò |
| --- | --- |
| `src/core/ai/aiClient.js` | Wrapper gọi BE. **Mọi hàm trả `result \| null`** — `null` = AI không trả lời / lỗi, caller tự fallback |
| `src/features/ai/data/useAi.js` | Hook TanStack Query (`useMutation`) cho các endpoint AI trực tiếp |
| `src/features/ai/ui/ContextAssistant.jsx` | Panel trợ lý theo ngữ cảnh — dùng chung cho 4 vai trò |
| `src/features/ai/ui/SoapDraftPanel.jsx` | Panel bản nháp SOAP có version |
| `src/features/schedule/ui/ScheduleAssistant.jsx` | Đề xuất lịch bằng tiếng Việt (therapist) |

### Quy tắc "AI lỗi thì tính năng gốc vẫn dùng được"

Mọi panel AI **không** chặn thao tác chính của trang:

- `ContextAssistant` chỉ render thêm một section; nút submit của panel là
  nút riêng, không thay thế nút hành động chính.
- Khi AI lỗi, panel hiện thông điệp tiếng Việt. Nút "Tạo gợi ý AI" **vẫn
  bấm được** — nút chỉ bị disable trong lúc đang chờ (`disabled={pending}`),
  không disable theo `status`. Các form/table bên ngoài vẫn thao tác bình
  thường.
- `SoapDraftPanel` khi lỗi giữ nguyên nội dung đang chỉnh sửa
  (`error.message || 'Chưa thể xử lý. Nội dung đang chỉnh sửa vẫn được giữ lại.'`).
- `ScheduleAssistant` khi lỗi hiện thông báo và **không** chặn chọn giờ
  trực tiếp trên lịch.

---

## Trợ lý AI theo ngữ cảnh

`src/features/ai/ui/ContextAssistant.jsx`.

### Props

| Prop | Kiểu | Mô tả |
| --- | --- | --- |
| `capability` | `string` | Bắt buộc. Loại nội dung cần hỗ trợ (xem bảng vai trò) |
| `clientId` | `string` | Khách hàng (bắt buộc với capability cần hồ sơ) |
| `resourceId` | `string` | Tài nguyên cụ thể (bài tập, bài viết, chương trình, yêu cầu kết nối) |
| `sessionNumber` | `number` | Số buổi học (cho `lesson`) |
| `contextVersion` | `any` | Dùng làm phần của `key` → remount panel khi ngữ cảnh đổi |
| `title` | `string` | Tiêu đề hiển thị |
| `onAccept` | `fn` | Callback khi người dùng bấm "Đưa bản nháp vào trình soạn thảo" |
| `allowSharedText` | `bool` | Cho phép ô nhập nội dung chia sẻ với AI |

### Vòng đời

1. `ContextAssistant` (wrapper) tính `contextKey` từ
   `capability` + `clientId` + `resourceId` + `sessionNumber` +
   `contextVersion` → dùng làm `key` của `AssistantPanel`. Đổi ngữ cảnh →
   React remount → **xoá kết quả cũ**, tránh hiển thị gợi ý không còn đúng.
2. `AssistantPanel` giữ state cục bộ: `question`, `sharedText`, `pending`,
   `response`.
3. Submit → `POST /ai/assist` với timeout **60_000ms**.
4. Response lỗi (network/timeout) → `response = { status: 'unavailable',
   result: null }` — không throw ra ngoài.

### Hiển thị nguồn

Khi `status === 'ready'`, panel liệt kê nguồn đã dùng:

- Chỉ hiện nguồn có `id` nằm trong `response.result.sourceIds`.
- `href` bắt đầu bằng `/` và **không** bắt đầu bằng `//` → render thành
  `<a href>`. Ngược lại render text thuần (chống open redirect / link ngoài).
- Hiện `updatedAt` dạng `<time dateTime>` — người dùng biết dữ liệu từ lúc nào.

### `allowSharedText`

Chỉ bật ở nơi người dùng **chủ động** chọn chia sẻ:

| Nơi dùng | `allowSharedText` | `onAccept` |
| --- | --- | --- |
| `features/chat/ui/ChatThread.jsx` | ✔ | `setInput` — đưa vào ô soạn tin nhắn |
| `features/articles/ui/ArticleEditorModal.jsx` | ✔ | Chèn vào `body` của bài viết, **`published: false`** |
| `pages/SupervisorThreadsPage.jsx` | ✔ | `setDraft` — đưa vào ô ghi chú xử lý |

Panel có cảnh báo tiếng Việt: *"Chỉ phần bạn nhập ở đây được gửi để hỗ trợ
soạn nháp; kiểm tra thông tin riêng tư trước khi chia sẻ."*

---

## Mapping capability theo vai trò

| Vai trò | Nơi dùng | `capability` | Mục đích |
| --- | --- | --- | --- |
| **Client** | `pages/ClientDashboardPage.jsx` | `overview` | Bản tin cá nhân (lịch sắp tới, bài còn thiếu, tiến triển) |
| **Client** | `pages/ClientMoodPage.jsx` | `progress` | Diễn giải nhật ký mood (`contextVersion` = logs) |
| **Client** | `pages/ClientScreeningPage.jsx` | `progress` | Giải thích PHQ-9 / GAD-7 (`contextVersion` = histories) |
| **Client** | `features/curricula/ui/LearningWorkspace.jsx` | `lesson` | Hỏi đáp nội dung buổi học (cần `resourceId` + `sessionNumber`) |
| **Client** | `features/curricula/ui/LessonWorksheet.jsx` | `worksheet` | Gợi mở từng bước khi làm bài tập (cần `resourceId`) |
| **Client** | `features/chat/ui/ChatThread.jsx` | `conversation` | Soạn nháp từ nội dung người dùng chia sẻ |
| **Therapist** | `pages/TherapistDashboardPage.jsx` | `overview` | Chuẩn bị công việc |
| **Therapist** | `pages/TherapyLearningPage.jsx` | `overview` + `clientId` | Chuẩn bị buổi gặp |
| **Therapist** | `pages/TherapistNotesPage.jsx` → `features/ai/ui/SoapDraftPanel.jsx` | (endpoint riêng) | Soạn / lưu / duyệt SOAP |
| **Therapist** | `features/schedule/ui/ScheduleAssistant.jsx` | (endpoint riêng) | Đề xuất lịch bằng tiếng Việt |
| **Supervisor** | `pages/SupervisorDashboardPage.jsx` | `operations` | Tổng hợp vận hành |
| **Supervisor** | `pages/SupervisorQueuePage.jsx` | `intake` + `clientId` + `resourceId` | Tóm tắt đánh giá ban đầu trong hàng đợi |
| **Supervisor** | `pages/SupervisorThreadsPage.jsx` | `safety` + `clientId` | Soạn nháp ghi chú xử lý cảnh báo |
| **Admin** | `pages/AdminReportsPage.jsx` | `operations` | Diễn giải số liệu báo cáo |
| **Admin** | `features/articles/ui/ArticleEditorModal.jsx` | `content` | Soạn nội dung quản trị (bản nháp, chưa publish) |

### Quyền thực tế (BE quyết định, FE chỉ gửi capability)

BE là nơi quyết định capability nào hợp lệ với vai trò — xem
[ma trận quyền](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/docs/AI_REDIS.md#ma-trận-quyền-assistant).
FE **không** tự kiểm tra quyền; BE trả **403** nếu capability không hợp lệ với
vai trò.

> Vì vậy, một số capability có thể **trả 403 tại runtime** dù FE đã render
> panel — ví dụ `content` với client, hoặc `progress` với admin. Khi đó BE
> trả lỗi HTTP → `httpClient` throw → panel bắt và hiển thị trạng thái
> `unavailable`.

### Capability không dùng trong UI hiện tại

BE hỗ trợ `feedback` (phản hồi bài tập) — chưa thấy nơi dùng trong FE ở thời
điểm cập nhật.

---

## Xử lý trạng thái AI

`STATUS_MESSAGES` trong `ContextAssistant.jsx`:

| `status` | Thông điệp hiển thị | Nút "Tạo gợi ý AI" |
| --- | --- | --- |
| `disabled` | "Tính năng AI này hiện đang tắt. Bạn có thể tiếp tục thao tác bình thường." | Vẫn bấm được — nút chỉ disable khi `pending` |
| `insufficient_data` | "Chưa đủ dữ liệu để tạo gợi ý. Bạn có thể tiếp tục thao tác bình thường." | Vẫn bấm được |
| `quota_exceeded` | "AI đã đạt hạn mức sử dụng. Bạn có thể tiếp tục thao tác bình thường." | Vẫn bấm được |
| `stale` | "Dữ liệu đã thay đổi. Hãy tạo lại gợi ý từ dữ liệu mới." | Vẫn bấm được |
| `unavailable` | "AI hiện chưa sẵn sàng. Bạn có thể tiếp tục thao tác bình thường." | Vẫn bấm được |
| `ready` | (không hiện thông điệp) — render `summary`, `suggestions`, nguồn, nút nhận bản nháp | — |

> Nút **không** bị disable theo `status`: `<Button type="submit" disabled={pending}>`.
> Điều này có chủ ý — người dùng có thể thử lại sau khi hết quota hoặc khi
> lỗi tạm thời, thay vì phải reload trang.

`status` lạ (không có trong map) → fallback sang thông điệp của `unavailable`.

### `stale` phát sinh từ đâu

BE (`assistantService.ts`) trả `stale` khi **hai** điều kiện, đều được kiểm tra
sau khi đã gọi AI:

1. Nạp lại context bị **403/404** → mất quyền giữa lúc đang xử lý.
2. So **hash nội dung** nạp lại với hash nạp lần đầu (`queryHash`, bỏ qua
   `updatedAt`) → dữ liệu đã đổi trong lúc AI đang chạy.

Cả hai trả `result: null`, nên FE chỉ hiện thông điệp, không hiện gợi ý.

> Lưu ý: `ContextAssistant` chưa dùng cơ chế này để **chủ động** phát hiện
> thay đổi — nó chỉ phản ứng với `status` BE trả về. `contextVersion` mà
> component nhận là prop do **page** truyền vào, dùng để remount panel.

### Retry của `aiClient`

`src/core/ai/aiClient.js` — `withRetry`:

| Tham số | Giá trị | Ý nghĩa |
| --- | --- | --- |
| `AI_MAX_ATTEMPTS` | `2` | Tối đa 2 lần gọi |
| `AI_RETRY_DELAY_MS` | `600` | Delay giữa 2 lần |
| `AI_TOTAL_BUDGET_MS` | `75_000` | Ngân sách thời gian cho cả chuỗi retry |

Retry chỉ xảy ra khi kết quả `null` hoặc throw **và** còn đủ ngân sách cho
một lần gọi nữa.

**Ngoại lệ — `detectCrisisLlm`**: **không** retry. Đây là đường an toàn
(crisis); chậm một nhịp retry làm chậm phản hồi khẩn cấp, và caller đã có
keyword detector local làm fallback.

---

## Bản nháp SOAP có version

`src/features/ai/ui/SoapDraftPanel.jsx` — nằm trong tab "Ghi chú SOAP" của
`pages/TherapistNotesPage.jsx`.

### Luồng trên UI

1. Chọn buổi trị liệu → `useQuery(['soap-drafts', sessionId])` →
   `GET ai/soap-drafts?sessionId=…`.
2. Nhập nội dung muốn chia sẻ → **"Tạo bản nháp"** →
   `POST ai/soap-drafts` body `{ sessionId, transcript }` → draft version 1.
3. Sửa 4 trường S/O/A/P + `homeworkSuggestions` → **"Lưu bản nháp"** hoặc
   **"Duyệt và lưu ghi chú chính thức"** →
   `POST ai/soap-drafts/:id/{save|approve}` body `{ version, content }`.
4. **"Xem lịch sử phiên bản"** → `GET ai/soap-drafts/:id/history`.

Sau khi lưu/duyệt: `invalidateQueries(['soap-drafts', sessionId])` và
`invalidateQueries(['schedule'])` → UI đồng bộ mà không cần reload thủ công.

### Optimistic lock ở FE

Request **luôn** gửi `version` hiện tại (`draft.version`). Nếu BE trả **422**
("Bản nháp đã thay đổi. Hãy tải lại phiên bản mới."), panel hiện message
lỗi và **giữ nguyên nội dung đang chỉnh sửa** — người dùng không mất
gõ.

### Bản đã duyệt

Khi `draft.status === 'approved'`:

- Các textarea bị **disable** (`disabled={pending || draft.status === 'approved'}`).
- Ẩn nút "Lưu bản nháp" và "Duyệt và lưu ghi chú chính thức".
- Vẫn xem được lịch sử phiên bản.

### Lưu ý

- `homeworkSuggestions` là **mảng string** trong content JSON, nhưng UI hiển
  thị dạng textarea (mỗi dòng một bài) → `split('\n').filter(Boolean)`.
- Nội dung SOAP rỗng bị BE từ chối (**422**) — panel hiển thị message tiếng
  Việt của BE.

---

## Đề xuất lịch bằng tiếng Việt

`src/features/schedule/ui/ScheduleAssistant.jsx` (therapist).

### Luồng

1. Chọn client qua `ClientPickerField`.
2. Nhập yêu cầu bằng tiếng Việt (ví dụ *"ngày 20/12/2026 lúc 9 giờ, trong
   50 phút"*), tối đa 5000 ký tự.
3. `POST ai/schedule-draft` body `{ clientId, request }` →
   `{ draft: { title, scheduledAt, durationMin, clientId, counselorId } }`.
4. Panel hiển thị đề xuất + nhắc: *"Đây là đề xuất chưa lưu. Kiểm tra thời
   gian, chương trình và xung đột trước khi xác nhận."*
5. **"Mở đề xuất để kiểm tra và lưu"** → `onAccept(draft)` → mở form lịch để
   người dùng kiểm tra và **tự lưu**.

### Đặc tính quan trọng

- **Không tự đặt lịch.** Endpoint `/ai/schedule-draft` chỉ trả đề xuất; việc
  ghi lịch do người dùng xác nhận qua form lịch thông thường.
- BE từ chối lịch **không ở tương lai** hoặc thiếu thông tin → **422** với
  message tiếng Việt; panel hiển thị `err?.message`.
- Đổi client hoặc sửa yêu cầu → `setDraft(null)` xoá đề xuất cũ.
- `durationMin` giới hạn 5–480 phút; `scheduledAt` phải là ISO 8601 có
  múi giờ.

---

## Endpoint AI trực tiếp

`src/features/ai/data/useAi.js` — hook TanStack Query, tất cả là
`useMutation`.

| Hook | Hàm gọi | Endpoint | Retry |
| --- | --- | --- | --- |
| `useAiCrisisDetect` | `detectCrisisLlm` | `POST /ai/crisis/detect` | **Không** (đường an toàn) |
| `useAiChatAnalyze` | `analyzeChatLlm` | `POST /ai/chat/analyze` | `withRetry` (tối đa 2 lần) |
| `useAiThoughtCoach` | `coachThoughtRecord` | `POST /ai/thought-records/coach` | `withRetry` (tối đa 2 lần) |
| `useAiMatching` | `suggestMatchingLlm` | `POST /ai/matching/suggest` | `withRetry` (tối đa 2 lần) |
| `useAiSoapDraft` | `draftSoapNoteLlm` | `POST /ai/soap-note/draft` | `withRetry` (tối đa 2 lần) |
| `useAiStatus` | `getAiStatus` | `GET /ai/status` | **Không** — gọi thẳng `httpClient.get`, không qua `withRetry` |

> `useAiQuizGen` (`POST /ai/quiz/generate`) đã bị gỡ cùng hệ thống quiz —
> xem mục "Bài tập: mô hình nộp tệp" trong
> [`README.md`](../README.md).

> `/ai/status` chỉ cho **staff** (`therapist`, `supervisor`, `admin`) — client
> gọi sẽ nhận **403**.

Mọi hook trả `null` khi BE lỗi → caller fallback về heuristic local (keyword
crisis detector, regex matcher…).

> `useAiStatus` dùng `useMutation` dù đây là một `GET` — hành vi này được
> giữ nguyên để không đổi call site hiện có.

### Hai tầng retry độc lập

Cần phân biệt rõ, vì chúng ở hai tầng khác nhau:

| Tầng | Nơi | Cơ chế | Khi nào phát sinh |
| --- | --- | --- | --- |
| **Retry nghiệp vụ AI** | `core/ai/aiClient.js` → `withRetry` | Gọi lại endpoint khi trả `result: null` **hoặc** throw, tối đa `AI_MAX_ATTEMPTS` lần, chỉ khi còn đủ `AI_TOTAL_BUDGET_MS` | Provider trả 200 nhưng `result: null`, hoặc lỗi mạng/timeout |
| **Retry phiên/CSRF** | `core/http/httpClient.js` → interceptor | 401 → refresh token rồi retry 1 lần; 403 kèm mã lỗi CSRF → lấy token mới rồi retry 1 lần | Hết phiên đăng nhập, hoặc CSRF token bị rotate |

Hai tầng này **không suy ra lẫn nhau**:

- `ContextAssistant` gọi `httpClient.post` **trực tiếp**, không qua
  `aiClient.js` → **không** có retry nghiệp vụ AI; chỉ hưởng retry 401/403
  của `httpClient`. Lỗi/timeout → `status: 'unavailable'`.
- Các hook `useAi.*` gọi hàm trong `aiClient.js` → có retry nghiệp vụ, và
  vì `aiClient.js` cũng dùng `httpClient` nên **đồng thời** hưởng retry
  401/403.
- `getAiStatus` không dùng `withRetry` → không có retry nghiệp vụ.

> Không suy ra retry của `useAi.*` từ `httpClient`: `httpClient` chỉ retry
> 401/403, không retry lỗi 5xx hay timeout.

---

## Cấu hình

**FE không có biến env cho AI.** Toàn bộ cờ bật/tắt và hạn mức nằm ở BE:

| Biến BE | Tác động ở FE |
| --- | --- |
| `AI_ASSISTANT_ENABLED` | `false` → mọi `/ai/assist` trả `status: 'disabled'` → panel hiện thông điệp "Tính năng AI này hiện đang tắt" |
| `AI_ASSISTANT_DISABLED_CAPABILITIES` | Capability bị tắt → `disabled` cho capability đó |
| `AI_ASSISTANT_DISABLED_ROLES` | Vai trò bị tắt → `disabled` cho cả vai trò |
| `AI_MONTHLY_BUDGET_VND` | Hết hạn mức → `status: 'quota_exceeded'` |
| `OUTBOX_ENABLED` | Không ảnh hưởng trực tiếp tới FE. **Lưu ý**: ghi chú chính thức (`therapy_sessions.notes`) được ghi **đồng bộ** ngay trong transaction duyệt SOAP ở BE — không phụ thuộc outbox. Outbox chỉ lo phần **ghi audit** chạy nền (`soap.approved`) |

Biến FE liên quan (xem [`../README.md`](../README.md)) chỉ là
`VITE_API_URL` / `VITE_API_BASE_URL` — trỏ tới BE.

---

## Kiểm thử

```bash
npm test
npm run test:coverage
```

### Test AI ở FE

| File | Phạm vi |
| --- | --- |
| `src/core/ai/aiClient.test.js` | Wrapper gọi BE, trả `null` khi lỗi |
| `src/features/ai/ui/ContextAssistant.test.jsx` | Render theo `status`, hiện nguồn, chấp nhận bản nháp, remount khi đổi client |
| `src/features/ai/ui/SoapDraftPanel.test.jsx` | Luồng tạo / lưu / duyệt, xử lý bản đã duyệt |
| `src/features/schedule/ui/ScheduleAssistant.test.jsx` | Yêu cầu client + nội dung trước khi gọi; hiện lỗi API và cho phép thử lại; đề xuất **không** tự lưu |
| `src/pages/SupervisorThreadsPage.ai.test.jsx` | Tích hợp `ContextAssistant` vào trang supervisor |
| `src/features/curricula/ui/LessonWorksheet.test.jsx` | Tích hợp `ContextAssistant` vào worksheet |

> `ScheduleAssistant.test.jsx` xác nhận rõ: nút "Tạo đề xuất lịch" bị disable
> khi thiếu client hoặc thiếu yêu cầu; khi API lỗi thì hiện `role="alert"`
> và **không** gọi `onAccept`; và khi có đề xuất thì `onAccept` được gọi với
> `draft` — **không** có bước ghi lịch nào trong component.

### Về ngưỡng coverage

**FE không có ngưỡng coverage nào.** `vitest.config.js` của repo FE chỉ khai
báo `globals`, `environment: 'jsdom'`, `setupFiles` và `include`
(`src/**/*.{test,spec}.{js,jsx}`) — **không** có khối `coverage.thresholds`
hay `coverage.include`.

| | Ngưỡng coverage |
| --- | --- |
| `cbt-portal-client` (FE) | **Không có** — `npm run test:coverage` chỉ sinh report (text/html/lcov), không fail build khi dưới ngưỡng |
| `api-cbt-portal-client` (BE) | 80% lines/functions/statements, 75% branches — nhưng **chỉ** trên `src/modules/*/domain/`, `src/core/`, `src/config/`; **không** phủ `application/` |

Hệ quả: **không** có con số coverage nào của FE được bảo đảm bởi cấu hình
repo. Các phần AI ở FE (`aiClient.js`, `ContextAssistant.jsx`,
`SoapDraftPanel.jsx`, `ScheduleAssistant.jsx`) có test, nhưng tỉ lệ phủ
**chưa được xác minh đầy đủ** và không có ngưỡng chặn.

---

## Giới hạn đã biết / chưa xác minh đầy đủ

Các mục dưới đây **chưa được kiểm chứng đầy đủ**. Trạng thái "chưa xác minh
đầy đủ" nghĩa là **chưa tìm thấy bằng chứng trong repo**, không phải khẳng
định rằng tính năng đó chưa tồn tại.

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| **E2E bốn vai trò với AI** | Chưa xác minh đầy đủ | Grep trong `tests/` không thấy spec E2E nào tham chiếu `ContextAssistant`, `SoapDraftPanel`, `ScheduleAssistant` hay `/ai/assist` → chưa có E2E Playwright xác minh luồng: lấy đúng ngữ cảnh, hiện nguồn, duyệt/chỉnh sửa, không lộ dữ liệu chéo người dùng |
| **Single-flight nhiều tiến trình** | Chưa xác minh đầy đủ | Cơ chế nằm ở BE; FE không có gì để kiểm thử riêng, nhưng cần test tích hợp 2 BE instance |
| **Purge cache khi xoá tài khoản** | Chưa xác minh đầy đủ | FE **có** flow xoá tài khoản (`features/account-deletion/ui/AccountDeletionPage.jsx`) — cần xác minh cache AI theo `actorId` bị xoá và panel không còn gợi ý cũ |
| **Đổi phân công trong lúc AI đang chạy** | Chưa xác minh đầy đủ | BE có cơ chế `stale`; FE hiển thị thông điệp "Dữ liệu đã thay đổi" — cần test tích hợp xác nhận hành vi |
| **Xung đột lịch** | Chưa xác minh đầy đủ | FE **đã có** bộ phát hiện xung đột: `features/schedule/domain/conflictDetector.js` (`detectConflicts`, `detectConflictsForSession`, `getOverlapMinutes`) kèm test `conflictDetector.test.js` + `conflictMessages.test.js`. Còn lại: toàn bộ đường ghi lịch qua BE (multi-calendar, nhiều counselor) chưa được xác minh đầy đủ; `ScheduleAssistant` chỉ đề xuất, không tự kiểm tra xung đột |
| **Bộ đánh giá AI tiếng Việt** | Chưa xác minh đầy đủ | Tìm trong cả 2 repo không thấy bộ ca / golden dataset / benchmark cho ca thiếu dữ liệu, ý định tự hại, gợi ý ngoài nguồn hay nội dung độc hại. Chưa thể kết luận là chưa có hay chỉ là chưa xác minh — cần xác nhận với người phụ trách |
| **Số đo hiệu năng** | Không ghi nhận | Không có artifact đo còn tồn tại trong repo. **Không** dùng các con số đo hẹp làm SLA hay số liệu tải thực |

---

## Tài liệu liên quan

- [`../README.md`](../README.md) — tổng quan FE (stack, cấu trúc, env, E2E).
- [`CHAT_SEARCH.md`](./CHAT_SEARCH.md) — tìm kiếm trong hộp thư chat.
- [`MATCHING.md`](./MATCHING.md) — thuật toán AI therapist matching.
- [`CHANGELOG.md`](./CHANGELOG.md) — lịch sử thay đổi.
- [`REPOSITORY.md`](./REPOSITORY.md) — cấu trúc mono-repo + quy tắc trỏ link.
- Chuyên đề backend:
  [AI & Redis — BE](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/docs/AI_REDIS.md).
