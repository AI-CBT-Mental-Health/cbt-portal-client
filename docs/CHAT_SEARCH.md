# Tìm kiếm trong hộp thư chat (`/client/chat`)

> Tài liệu mô tả tính năng tìm kiếm của hộp thư chat phía client: tìm theo
> biệt danh, mã định danh và nội dung tin nhắn cũ; cách phân loại kết quả bằng
> nhãn; cách đọc lịch sử tin nhắn mã hoá trên thiết bị; và các ràng buộc bảo mật
> khi vault bị khoá.
>
> **Cập nhật lần cuối:** 2026-11-26
> **Commit tham chiếu:** `4c7ef39` — `feat: implement inbox message search functionality in chat`
> **Phạm vi:** repo FE `cbt-portal-client`, branch `develop-v2`.

---

## 1. Tóm tắt

Hộp thư chat của client (`/client/chat`) có ô tìm kiếm ngay trên sidebar. Một
từ khoá duy nhất có thể khớp theo **3 kiểu** khác nhau, và mỗi kiểu được gắn
nhãn riêng trên từng dòng kết quả:

| Nhãn hiển thị | Nguồn khớp | Ý nghĩa |
| --- | --- | --- |
| `Khớp biệt danh` | Biệt danh (nickname) của đối phương | Tên hiển thị trong hộp chat khớp từ khoá |
| `Khớp ID` | Mã định danh (`@unique-code`) | Khớp mã định danh, kể cả khi không có dấu `@` |
| `Tin nhắn cũ: "…"` | Nội dung tin nhắn trong lịch sử | Khớp nội dung 1 tin nhắn cũ đã tải về |

Một dòng có thể mang **nhiều nhãn cùng lúc** (vd vừa khớp biệt danh vừa khớp
mã định danh).

> **Điểm quan trọng:** toàn bộ tìm kiếm tin nhắn **chạy phía client**, sau khi
> lịch sử đã được tải về. Backend **không** có endpoint search full-text. Xem
> [§4](#4-tìm-tin-nhắn-chạy-phía-client) để hiểu giới hạn này.

---

## 2. Vị trí & phạm vi

| Mục | Chi tiết |
| --- | --- |
| Route | `/client/chat` → `src/pages/ClientChatInboxPage.jsx` |
| Component UI | `src/features/chat/ui/ChatInboxList.jsx` |
| Hook tìm kiếm | `src/features/chat/data/useInboxMessageSearch.js` |
| Logic match thuần | `src/features/chat/domain/inboxSearch.js` |
| Viewpoint | `viewpoint="client"` — ô tìm kiếm **chỉ hiển thị cho client** |

Ở góc nhìn `counselor` / `supervisor` (`/therapist/chat`), `ChatInboxList` **không**
render ô tìm kiếm và `useInboxMessageSearch` được gọi với query rỗng → không
phát sinh request nào.

### Layout sidebar — cuộn độc lập

Sidebar là split-view 2 cột. Cấu trúc chiều cao được chồng lên nhau để **vùng
cuộn không chồng lên vùng tiêu đề**:

```
ClientChatInboxPage.jsx
└── <div className="flex h-full min-h-0 flex-1 overflow-hidden">   ← root
    ├── <aside className="flex h-full min-h-0 ... flex-col overflow-hidden">
    │   ├── <div className="px-5 pb-3 pt-6">  ← header "Tin nhắn"  (KHÔNG cuộn)
    │   └── <div className="min-h-0 flex-1 overflow-hidden">      ← vùng cuộn
    │       └── <ChatInboxList viewpoint="client" />
    │           └── <div className="flex h-full min-h-0 flex-col">
    │               ├── ô tìm kiếm      (shrink-0)
    │               ├── filter chips     (sticky top-0 z-10)
    │               ├── thanh trạng thái (shrink-0)
    │               └── <div className="relative min-h-0 flex-1 overflow-hidden">
    │                   └── <ScrollView height="100%" ... />    ← vùng cuộn duy nhất
    └── <main>  ← khung chat đang chọn
```

Ba điều kiện phải có để sidebar cuộn độc lập với khung chat:

1. `min-h-0` trên mọi flex item dọc trong chuỗi — thiếu nó, flex item không co
   lại được và toàn bộ trang sẽ cuộn thay vì chỉ vùng thread list cuộn.
2. `overflow-hidden` trên wrapper `<aside>` và vùng bọc `min-h-0 flex-1`.
3. `ScrollView` với `height="100%"` — dùng `max-h` sẽ phình theo nội dung và
   làm mất cơ chế scroll-snap của `ScrollView`.

Phần cuộn dọc thực sự nằm trong `ScrollView` (`src/features/list-view/ui/ScrollView.jsx`),
dùng CSS Scroll Snap (`snap-y snap-proximity`). `ScrollView` tự đo chiều cao
thật của từng row để chia trang, có `IntersectionObserver` gọi `onLoadMore` khi
sentinel lọt vào vùng prefetch.

> **Lưu ý:** `ScrollView` chỉ nhận `height` cố định khi nội dung **dài hơn**
> viewport. Khi danh sách ngắn (vd sau khi lọc còn 1–2 thread), frame chuyển
> sang `height: auto` và bỏ `overflow-y-auto` → không còn thanh cuộn giả.

---

## 3. Tìm theo biệt danh & mã định danh

### 3.1 Nguồn dữ liệu

BE serialize thread (`serializeThreadFor` trong
`api-cbt-portal-client/src/modules/chat/presentation/chat.routes.ts`) trả:

| Field | Ý nghĩa | Có cho ai |
| --- | --- | --- |
| `clientName` | Biệt danh của client | Chỉ nhân viên (counselor / supervisor). Với client → `null` |
| `clientAlias` | Alias ẩn danh (`Bệnh nhân #XXXX`) | Tất cả |
| `counselorName` | Biệt danh của bác sĩ | Tất cả |
| `supervisorName` | Biệt danh của giám sát viên | Tất cả |
| `clientId` / `counselorId` / `supervisorId` | UUID nội bộ | Tất cả |

Tên trong hộp chat luôn ở dạng **`Biệt danh (@mã-định-danh)`** — ví dụ
`Cô Linh (@co-linh-2m8q)`. Mã định danh là `users.unique_code` ở BE
(module `identity`), sinh tự động và unique toàn hệ thống.

### 3.2 Quy tắc khớp

Logic nằm trong `matchInboxIdentity(thread, viewpoint, query)`
(`src/features/chat/domain/inboxSearch.js`):

- **Chuẩn hoá**: `toLocaleLowerCase('vi')` + `trim()` cho cả từ khoá và giá trị
  so sánh → không phân biệt hoa/thường, không phân biệt tiếng Việt có dấu.
- **Bỏ mã định danh khỏi tên** khi so khớp biệt danh: regex
  `/\s*\(\s*@[^)]*\)/g` gỡ phần `(@co-linh-2m8q)` → tên so sánh là `Cô Linh`.
  Nhờ vậy gõ `Linh` khớp `Cô Linh`, không bị nhiễu bởi mã.
- **Tách mã định danh**: regex `/@([\w-]+)/g` rút `@co-linh-2m8q` → `co-linh-2m8q`.
- **Dấu `@` là tuỳ chọn**: khi so khớp ID, cả hai vế đều bỏ dấu `@` ở đầu →
  gõ `@co-linh`, `co-linh` hay chỉ `2m8q` đều khớp.
- **Query rỗng hoặc chỉ `@`** → không khớp gì.

### 3.3 Khớp theo viewpoint

Hàm khớp khác nhau tuỳ góc nhìn, vì mỗi phía chỉ "thấy" tên của đối phương:

| Viewpoint | Tên được so | ID được so |
| --- | --- | --- |
| `client` | `counselorName` (thread chăm sóc) hoặc `supervisorName` (thread giám sát) | `counselorId` / `supervisorId` + mã trích từ tên đối phương |
| `counselor` | `clientName`, `clientAlias` | `clientId` + mã trích từ `clientName` |

Với thread giám sát (`kind === 'supervision'`) ở góc nhìn client, tên hiển thị
rơi về nhãn chức danh `'Giám sát viên'` khi `supervisorName` trống.

---

## 4. Tìm tin nhắn — chạy phía client

### 4.1 Vì sao chạy phía client?

Backend **không** có endpoint full-text search cho tin nhắn. Tìm kiếm tin nhắn
được thực hiện **phía client, sau khi lịch sử chat đã được tải về**:

```
GET /api/v1/chat/threads/:id/messages?limit=100&cursor=<cursor>
        │
        ▼
  useInboxMessageSearch
        │  decrypt (nếu mã hoá) → matchInboxMessages() → so trên client
        ▼
  { matches: { [threadId]: 'nội dung khớp' } }
```

Hệ quả trực tiếp: **chỉ những hội thoại đã được tải về mới tìm được tin nhắn
cũ**. Muốn tìm trong hội thoại chưa tải, người dùng phải bấm nút
**"Tải thêm hội thoại để tìm kiếm"** (hiện khi `hasNextPage` còn đúng).

### 4.2 Thuật toán khớp nội dung

`matchInboxMessages(messages, query)` (`src/features/chat/domain/inboxSearch.js`):

- So khớp là **substring không phân biệt hoa/thường** trên
  `message.searchableBody ?? message.body`.
- `searchableBody` là plaintext đã giải mã; `body` là plaintext thường.
- Tin nhắn **chưa giải mã được** có `body = null` → **không** khớp (không bao
  giờ so khớp trên ciphertext).
- Chỉ giữ lại **tin nhắn khớp đầu tiên** của mỗi thread làm kết quả hiển thị.

### 4.3 Debounce, phân trang & huỷ request

`useInboxMessageSearch(threads, query)` quản lý 3 thứ cùng lúc:

| Cơ chế | Chi tiết |
| --- | --- |
| **Debounce 350 ms** | `setTimeout` 350 ms trước khi bắt đầu quét. Query mới gõ đè lên query cũ → timer cũ bị `clearTimeout`. |
| **Abort request** | `AbortController` — `controller.abort()` khi unmount hoặc khi dependency đổi. Signal được truyền vào `apiFetch(..., { signal })` (mới thêm ở `src/core/http/httpClient.js`) → huỷ request HTTP thật, không chỉ bỏ qua kết quả. |
| **Phân trang lịch sử** | Mỗi thread được quét với `limit=100`, lấy `nextCursor` từ response để đọc tiếp các trang cũ hơn. Vòng lặp **dừng sớm** ngay khi đã tìm thấy 1 tin nhắn khớp trong thread đó (`while (cursor && !matches[thread.id])`). |

**Giới hạn về mặt hiệu năng** (có trong code, không phải giả định):

- Quét **tuần tự từng thread** — comment trong code ghi rõ: *"Keep network and
  decryption work bounded to one conversation at a time."* Tức là tối đa 1
  request `/messages` đang bay tại một thời điểm.
- `pickSendStrategy` chỉ được gọi **một lần cho mỗi thread** (cache bằng
  `strategy ??=`) → không gọi lại `GET /crypto/me` cho từng tin nhắn.
- `threadKey` = chuỗi `id:lastMessageAt` của tất cả thread → effect chỉ chạy lại
  khi query, user, hoặc **nội dung thread thực sự thay đổi**; không chạy lại khi
  object pagination đổi identity.

### 4.4 Kết quả trả về

```js
{
  matches: { [threadId]: 'nội dung tin nhắn khớp' },  // plaintext đã giải mã
  locked: boolean,   // có tin nhắn mã hoá chưa giải mã được
  failed: boolean,   // có thread nào lỗi request
  loading: boolean,
  query, userId, threadKey
}
```

Khi `query` / `userId` / `threadKey` thay đổi, hook trả
`{ matches: {}, loading: true }` ngay lập tức → UI hiện trạng thái
"Đang tìm trong tin nhắn cũ…" thay vì hiển thị kết quả cũ (stale).

---

## 5. Tin nhắn mã hoá & trạng thái vault

### 5.1 Nguyên tắc: chỉ tìm được khi giải mã được

Tin nhắn mã hoá trong hộp thư **không thể** tìm bằng plaintext của server —
server chỉ giữ `ciphertext` + `nonce` + `wrap`. Muốn tìm nội dung, client phải
**tự giải mã** rồi mới so khớp.

Vì vậy: **tin nhắn mã hoá chỉ tìm được khi vault của người dùng đang mở
khoá** (private key còn trong RAM) **và** người dùng là thành viên hợp lệ
(nhận được `wrap` của mình từ BE).

### 5.2 Luồng giải mã trong search

Trong `useInboxMessageSearch`, với mỗi tin nhắn có `message.ciphertext &&
message.nonce`:

1. `pickSendStrategy(thread, userId)` xác định chiến lược (cache 1 lần/thread).
2. `decryptIncomingMessage(message, strategy, userId, message.wrap)` giải mã.
3. Nếu trả `null` → phân loại trạng thái:
   - `strategy.kind === 'locked'` hoặc `'pending'` → gắn cờ **`locked = true`**.
   - Ngược lại → gắn cờ **`failed = true`**.
4. Nếu giải mã thành công → tin nhắn được đẩy vào mảng `readable` kèm
   `searchableBody` = plaintext, rồi đưa qua `matchInboxMessages`.

> `decryptIncomingMessage` hỗ trợ cả 2 thế hệ envelope: **v2** (multi-recipient,
> gỡ CK từ `wrap` của chính người gọi) và **v1** (legacy, ECDH trực tiếp).

### 5.3 Hành vi khi vault bị khoá (fail-closed)

`pickSendStrategy` trả về `SendStrategy` là discriminated union:

| `kind` | `reason` | Ý nghĩa | Hành vi trong search |
| --- | --- | --- | --- |
| `encrypted` | — | Có private key → giải mã được | Tin nhắn mã hoá **có thể** tìm thấy |
| `locked` | `vault-locked` | Có key nhưng vault đang khoá (reload trang) | Không giải mã được → cờ `locked` |
| `locked` | `missing-local-key` | Server có key, nhưng thiếu record vault local | Không giải mã được → cờ `locked` |
| `pending` | — | Strategy chưa xác định xong | Không giải mã được → cờ `locked` |
| `plaintext` | `no-key` | Chưa thiết lập E2E key | Tin nhắn plaintext → tìm thấy bình thường |
| `plaintext` | `peer-no-key` | Đối phương chưa có key | Tin nhắn plaintext → tìm thấy bình thường |

**Ràng buộc bảo mật quan trọng:**

- Vault bị khoá ⇔ private key **không** còn trong RAM (sau khi reload trang).
  Khi đó client **không** gửi plaintext và cũng **không** giải mã được ⇒
  tìm kiếm tin nhắn mã hoá **fail-closed**, không suy đoán.
- `hasVault()` / `isVaultUnlocked()` bọc trong `try/catch` → môi trường không có
  IndexedDB (SSR / test) được coi là "không có vault local" thay vì làm vỡ luồng.
- BE chỉ trả `wrap` của **chính người gọi** (`getWrapsForCaller`) → không có
  đường nào để đọc nội dung của người khác.
- Khi supervisor đọc qua lớp escrow, BE ghi audit `chat_escrow_read` cho mỗi
  tin nhắn.

### 5.4 Thông báo cho người dùng

`ChatInboxList` render trong khối `role="status"`:

| Điều kiện | Thông báo |
| --- | --- |
| `messageSearch.loading` | "Đang tìm trong tin nhắn cũ…" |
| `messageSearch.locked` | "Mở khóa chat để tìm đầy đủ tin nhắn mã hóa." |
| `messageSearch.failed` | "Chưa tìm được trong một số hội thoại. Vui lòng thử lại." |
| `hasNextPage` | Nút "Tải thêm hội thoại để tìm kiếm" |

> **Không** có nhãn riêng cho "vault khoá" — cờ `locked` dùng chung cho mọi
> trường hợp giải mã không được (khoá, pending, thiếu key local).

---

## 6. Ràng buộc & giới hạn đã biết

| # | Ràng buộc | Hệ quả | Nơi xử lý |
| --- | --- | --- | --- |
| 1 | Tìm tin nhắn chỉ quét **các thread đã tải** | Tin nhắn trong thread chưa tải không tìm thấy | Nút "Tải thêm hội thoại để tìm kiếm" |
| 2 | Tìm tin nhắn **phía client** | Tốn request; BE không có endpoint search | `useInboxMessageSearch` |
| 3 | Không tìm được trong **tin nhắn mã hoá khi vault khoá** | Cờ `locked` + hướng dẫn mở khoá | `pickSendStrategy` + UI |
| 4 | Chỉ khớp **substring** trên plaintext | Không hỗ trợ tìm gần đúng / sai chính tả | `matchInboxMessages` |
| 5 | Quét **tuần tự từng thread** | Nhiều thread → tìm lâu hơn | `useInboxMessageSearch` |
| 6 | Mỗi thread dừng sớm khi đã có 1 kết quả | Chỉ hiển thị tin nhắn khớp đầu tiên | `while (cursor && !matches[thread.id])` |
| 7 | Tìm kiếm chỉ có ở góc nhìn **client** | Counselor / supervisor không có ô tìm | `isClient` guard trong `ChatInboxList` |
| 8 | Kết quả khớp tên **ẩn mã định danh** khỏi UI | Mã chỉ hiện qua nhãn "Khớp ID" | `visibleName()` |
| 9 | `clientName` **không** gửi cho client | Client chỉ tìm được tên bác sĩ / giám sát viên | BE `serializeThreadFor` |

---

## 7. Testing

### 7.1 Test tự động

| File | Phạm vi |
| --- | --- |
| `src/features/chat/domain/inboxSearch.test.js` | Tách nhãn nickname vs id; viewpoint client vs counselor; khớp tin nhắn cũ; bỏ qua tin nhắn chưa giải mã; query rỗng |
| `src/features/chat/data/useInboxMessageSearch.test.jsx` | Đọc nhiều trang lịch sử + truyền `signal` huỷ; báo `locked` khi vault khoá; báo `failed` khi request lỗi |
| `src/features/chat/ui/ChatInboxList.supervision.test.jsx` | aria-label của ô tìm kiếm; tên hiển thị không chứa mã định danh |

Chạy:

```bash
npm test -- src/features/chat/domain/inboxSearch.test.js \
             src/features/chat/data/useInboxMessageSearch.test.jsx \
             src/features/chat/ui/ChatInboxList
```

### 7.2 Kiểm thử thủ công

1. Mở `/client/chat` → gõ tên biệt danh của bác sĩ (vd `Linh`) → kết quả có
   nhãn **"Khớp biệt danh"**.
2. Gõ `@co-linh` hoặc `co-linh` hoặc `2m8q` → nhãn **"Khớp ID"**.
3. Gõ một cụm từ chỉ nằm trong tin nhắn **cũ** (không nằm ở preview) → nhãn
   **"Tin nhắn cũ: "…""**.
4. Mở khoá chat ở trạng thái vault đã khoá (reload trang) → tìm trong tin nhắn
   mã hoá → hiện "Mở khóa chat để tìm đầy đủ tin nhắn mã hóa." và **không** có
   nhãn tin nhắn cũ cho nội dung đó.
5. Kiểm tra sidebar cuộn độc lập: cuộn danh sách thread → khung chat bên phải
   và tiêu đề "Tin nhắn" **không** bị cuộn theo.
6. Nhấn "Tải thêm hội thoại để tìm kiếm" → tìm lại → kết quả từ thread mới tải
   xuất hiện.

---

## 8. Cấu trúc file liên quan

```
src/features/chat/
├── domain/
│   ├── inboxSearch.js                    # matchInboxIdentity + matchInboxMessages (thuần, không React)
│   ├── inboxSearch.test.js
│   ├── keyVault.js                       # vault E2E: mã hoá AES-GCM, khoá/mở khoá, RAM-only
│   └── cryptoClient.js                   # envelope v2 (XChaCha20-Poly1305 + HKDF wrap)
├── data/
│   ├── useInboxMessageSearch.js          # hook: debounce 350ms, AbortController, phân trang lịch sử
│   ├── useInboxMessageSearch.test.jsx
│   ├── useE2EChat.js                     # pickSendStrategy + decryptIncomingMessage
│   └── useChatSocket.js                  # useChatThreads (cursor pagination)
├── ui/
│   ├── ChatInboxList.jsx                 # ô tìm kiếm, filter chips, nhãn kết quả
│   └── ChatInboxList.*.test.jsx
└── ui/CounselorChatThreadPanel.jsx       # khung chat đang chọn

src/pages/
├── ClientChatInboxPage.jsx               # /client/chat — split-view, sidebar cuộn độc lập
└── CounselorChatInboxPage.jsx            # /therapist/chat — không có ô tìm kiếm

src/core/http/httpClient.js               # apiFetch hỗ trợ opts.signal (cho AbortController)
src/features/list-view/ui/ScrollView.jsx  # vùng cuộn scroll-snap + phân trang
```

---

## 9. Liên kết

- **Backend**: `GET /api/v1/chat/threads/:id/messages?limit&cursor` —
  `api-cbt-portal-client/src/modules/chat/presentation/chat.routes.ts`.
  Trả `{ messages, nextCursor }`; mỗi tin nhắn mã hoá kèm `wrap` của riêng người gọi.
- **Mã định danh**: `users.unique_code` — module `identity` ở BE
  (`src/modules/identity/domain/uniqueCode.ts`).
- **E2E crypto**: `src/features/chat/data/useE2EChat.js` — mô hình envelope v2
  multi-recipient, `pickSendStrategy`, `decryptIncomingMessage`.
- **Vault**: `src/features/chat/domain/keyVault.js` — PBKDF2-SHA256 310000 vòng +
  AES-GCM-256; private key chỉ tồn tại trong RAM (`unlockedVaults`), bị xoá khi
  `lockVault()` (gọi khi logout).
- **Tài liệu liên quan trong repo**: [`CHANGELOG.md`](./CHANGELOG.md),
  [`MATCHING.md`](./MATCHING.md), [`REPOSITORY.md`](./REPOSITORY.md).
