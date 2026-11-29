# Cấu trúc Repository

> Tài liệu này giải thích cấu trúc **mono-repo** của dự án MIND và cách
> trỏ link giữa các repo cho đúng — đặc biệt khi render trên GitHub.

## Mono-repo = nhiều repo Git cạnh nhau

Dự án MIND gồm **nhiều repo Git độc lập**, mỗi repo tự có `package.json`,
CI riêng, release riêng, v.v. Repo này nằm ở thư mục
`cbt-portal-client/` trong workspace lớn, **KHÔNG phải submodule** —
chỉ là convention đặt cạnh nhau cho tiện dev.

### Workspace layout trên local

```
ai-cbt-mental-health/                  # workspace lớn (KHÔNG có git)
├── api-cbt-portal-client/             # repo BE (repo riêng)
│   ├── .git/                          # git riêng
│   ├── package.json
│   └── docs/
│       └── REPOSITORY.md              # mirror file này
│
├── cbt-portal-client/                 # repo FE (đây là repo này)
│   ├── .git/                          # git riêng
│   ├── package.json
│   ├── src/
│   └── docs/
│       └── REPOSITORY.md              # file này
│
└── .cursor/                           # rule + skill + scratch (KHÔNG push)
    ├── rules/
    └── skills/
```

### Quy tắc trỏ link giữa các repo

Vì mỗi sub-folder là 1 repo Git riêng nên **GitHub UI sẽ không theo
đường dẫn tương đối** `../<other-repo>/...` được. Phải dùng **URL GitHub
tuyệt đối** với branch cụ thể.

| Loại link | Cú pháp | Ví dụ |
| --- | --- | --- |
| **Cùng repo (file nội bộ)** | Đường dẫn tương đối `./` hoặc tuyệt đối `/` | `[`./vite.config.js`](./vite.config.js)` |
| **Repo khác (README, docs)** | URL GitHub tuyệt đối + branch | `[`api-cbt-portal-client`](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/README.md)` |
| **Repo khác (file code cụ thể)** | URL GitHub + `/blob/<branch>/<path>` | `[`docker-compose.infra.yml`](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/docker/docker-compose.infra.yml)` |
| **Filesystem local (code đọc file)** | Đường dẫn tương đối OS — KHÔNG phải link | `const path = '../api-cbt-portal-client/src/database/seeds/'` |

### Quy ước đặt tên branch

Hiện tại cả 2 repo dùng chung branch `develop-v2` cho môi trường dev.
Khi release có thể đổi tên (vd `main`, `release/2026.Q1`) — lúc đó phải
update link trong README của cả 2 repo.

> **TODO khi đổi branch**: dùng `git grep '../cbt-portal-client\|../api-cbt-portal-client'`
> để quét nhanh chỗ còn link cũ trong repo này.

## Danh sách repo trong workspace

| Repo | Path local | URL GitHub | README |
| --- | --- | --- | --- |
| **FE — Portal** (repo này) | `cbt-portal-client/` | https://github.com/ai-cbt-mental-health/cbt-portal-client | [`../README.md`](../README.md) |
| **BE — API** | `../api-cbt-portal-client/` | https://github.com/ai-cbt-mental-health/api-cbt-portal-client | [README trên GitHub](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/README.md) |

## Workflow dev khi cần cả 2 repo cùng lúc

1. **Clone 2 repo cạnh nhau** (xem layout ở trên).
2. Seed data (`npm run seed`) của BE đọc JSON từ `seeds/fixtures/data/`
   ngay trong repo BE — **không** đọc chéo sang repo FE. Nên việc seed
   không cần FE nằm cạnh nhau (chỉ cần cho `npm install`).
3. Khi build production, FE và BE deploy độc lập — không cần layout cạnh
   nhau.

## Tài liệu nội bộ repo này

- [`../README.md`](../README.md) — tổng quan FE.
- [`./MATCHING.md`](./MATCHING.md) — thuật toán AI therapist matching.
- [`./AI_REDIS.md`](./AI_REDIS.md) — trợ lý AI + Redis phía frontend:
  mapping capability theo 4 vai trò, `ContextAssistant`, `SoapDraftPanel`,
  `ScheduleAssistant`, xử lý trạng thái AI, giới hạn chưa xác minh đầy đủ.
- [`./CHAT_SEARCH.md`](./CHAT_SEARCH.md) — tìm kiếm trong hộp thư chat
  (`/client/chat`): biệt danh / mã định danh / tin nhắn cũ, nhãn kết quả,
  tìm trong tin nhắn mã hoá, hành vi khi vault bị khoá, layout sidebar cuộn
  độc lập.
- [`./CHANGELOG.md`](./CHANGELOG.md) — lịch sử thay đổi (Keep a Changelog 1.1.0).
- [`../tests/e2e-full-flow/README.md`](../tests/e2e-full-flow/README.md) — E2E full-flow.

> **Bài tập (mô hình nộp tệp):** mô tình luồng giao bài → nộp tệp → chấm →
> lịch sử version nằm ở mục "Bài tập: mô hình nộp tệp" trong
> [`../README.md`](../README.md) — không có file doc riêng.

## Tài liệu ở repo BE

- [AI & Redis — chuyên đề backend](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/docs/AI_REDIS.md)
  → kiến trúc AI, Redis 2 instance, single-flight, quota, outbox/BullMQ, SOAP
  version/approval, giới hạn chưa xác minh đầy đủ.
- [README của BE](https://github.com/ai-cbt-mental-health/api-cbt-portal-client/blob/develop-v2/README.md)
  → stack, biến môi trường, migration, danh sách endpoint.
