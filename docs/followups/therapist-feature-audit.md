# Follow-up: feature audit SchedulePage + QuestionBankPage

> ⚠️ **Lỗi thời — `QuestionBankPage` đã bị gỡ.**
> Hệ thống quiz/question bank đã bị xoá khi bài tập chuyển sang mô hình
> nộp tệp (tham vấn viên giao *hướng dẫn + hạn nộp*, client nộp file).
> Tài liệu này được giữ lại làm **lịch sử** các quyết định thiết kế trước đây
> — phần `SchedulePage` vẫn còn hiệu lực; phần `QuestionBankPage` không còn
> áp dụng. Xem mục "Bài tập: mô hình nộp tệp" trong
> [`../../README.md`](../../README.md).

## Context
- Phase 1-3 đã redesign toàn bộ 6 page active của role `/therapist` (Dashboard,
  Clients, Inbox, Notes, Assignments, Profile) theo editorial pattern của
  `/client`.
- 2 page còn lại là `SchedulePage` và `QuestionBankPage` (đã được liệt kê trong
  inventory therapist ban đầu là "feature stub").

## Mục tiêu
Audit 2 page này để quyết định: redesign editorial ngay (nếu là page "active"
bình thường) hay để dành cho phase sau (nếu thực sự là feature stub cần định
hình trước).

## Tasks

### 1. SchedulePage
- [ ] Đọc `src/pages/SchedulePage.jsx` — xác định scope (calendar drag-to-schedule?
  read-only week view? hybrid?)
- [ ] Xem có overlap với `/therapist/dashboard` (sắp tới sessions) không
- [ ] Nếu active page: redesign editorial — Calendar grid editorial (hairline
  dividers, serif time labels) thay cho CalendarGrid nặng
- [ ] Nếu stub: cần design riêng với product, defer

### 2. QuestionBankPage
- [ ] Đọc `src/pages/QuestionBankPage.jsx` — xác định scope (CRUD question bank?
  chỉ browse?)
- [ ] Nếu active: redesign editorial — table question thành row list
- [ ] Nếu stub: defer

## Out-of-scope hiện tại
- File này là TODO follow-up sau Phase 3.
- Phạm vi `/supervisor` (xem có bị impact khi sửa `EditorialRowList` không)
  cũng cần verify — chạy `npx vitest run src/pages/Supervisor*` trước khi đụng.

## Liên kết
- Transcript: `2e12a5b7-779c-49fb-bdbd-59b005f4acc9`
- Design ref: `src/pages/ClientDashboardPage.jsx` (editorial pattern)
- Editorial primitives: `src/components/ui/editorial/` (8 components)
