# Follow-up Phase 4: Audit SchedulePage + QuestionBankPage

> ⚠️ **Lỗi thời — phần `QuestionBankPage` đã bị gỡ.**
> Hệ thống quiz/question bank đã bị xoá khi bài tập chuyển sang mô hình
> nộp tệp (tham vấn viên giao *hướng dẫn + hạn nộp*, client nộp file).
> Tài liệu này được giữ lại làm **lịch sử** các quyết định thiết kế trước đây
> — phần `SchedulePage` vẫn còn hiệu lực; phần `QuestionBankPage` không còn
> áp dụng. Xem mục "Bài tập: mô hình nộp tệp" trong
> [`../../README.md`](../../README.md).

## Quyết định: REDESIGN CẢ HAI

Hai page này trông là "feature stub" ở layer `pages/` (16-19 dòng wrapper), nhưng
logic thật nằm ở `features/`:

- `features/schedule/ui/SchedulePage.jsx` (317 dòng) — full-featured calendar
- `features/questionBank/ui/QuestionBankPage.jsx` (437 dòng) — full CRUD

Cả hai đều đang dùng `cbt-section-heading` (hero cũ), `<Card>` bao toolbar, pill
`bg-brand-600` cho tab → không nhất quán với editorial pattern đã áp dụng cho 6
page therapist. Vì vậy **redesign cả hai**, với phạm vi rõ ràng cho từng cái.

## SchedulePage (calendar) — editorial chrome only

### Đã làm (Phase 4)
- Hero cũ (cbt-section-heading) → `EditorialHero` serif 44px.
- `<Card>` bao toolbar → `EditorialSection` ruler-line + DateNavigator bên trong.
- 4 stats inline `<Badge>` → `EditorialStat` 4-up với severity color.
- CTA "Export ICS" → `Button` outline (giữ nguyên pattern, không pill).
- ConflictWarning, SessionDetailModal giữ nguyên.

### Không redesign (và lý do)
- **MonthView / WeekView / DayView / ListView** — calendar grid là functional
  UI. Cần cells + columns + rows để render event block theo tọa độ thời gian
  (`top: 8px` theo `hour * 50px`). Pattern editorial (hairline + serif) không
  phù hợp grid layout. Nếu ép editorial vào grid sẽ phá logic drop-to-day
  (drag-and-drop via @dnd-kit dựa trên DOM rect).
- **DateNavigator** — view switcher thuộc calendar component, nên nằm cùng
  calendar grid context. Cũng là functional control (Today/Prev/Next).
- **ScrollRegion** — scroll container với tinh chỉnh `max-h-[calc(100vh-Nrem)]`
  cho calendar cao ~1000-1400px. Đã có editorial scrollbar global từ
  `EditorialKeyframes` (hairline tone-on-tone).
- **SessionDetailModal** — modal pattern, đã out-of-scope editorial theo risk
  flag.
- **ConflictWarning** — banner alert, đã out-of-scope editorial.

## QuestionBankPage (CRUD) — full editorial

### Đã làm (Phase 4)
- Hero cũ (cbt-section-heading) → `EditorialHero` serif 44px.
- 3 StatCard box (icon bg-brand-50) → `EditorialStat` 3-up.
- Tab "rounded-full bg-brand-600" pill → `EditorialTabBar` underline.
- `<Card>` bg-blue-50 callout cho read-only note → `EditorialCallout` tone="slate".
- `<Card interactive>` cho question row → `EditorialRowList` divide-y + `EditorialRow`.
- Button pill "Sao chép" / "Thêm" / "Sửa" / "Xoá" → inline-link underline.
- QuestionRow có row component riêng để giảm duplication giữa admin/therapist.

### Không redesign (và lý do)
- **QuestionBankEditor** — form pattern, đã out-of-scope editorial.
- **ConfirmAction** — modal confirm pattern, đã out-of-scope editorial.

### Cả admin lẫn therapist dùng chung
Component này phục vụ 2 role (`userRole="admin"` và `userRole="therapist"`).
Sau redesign, cả 2 đều dùng cùng editorial pattern, chỉ khác data + quyền.
Đây là điểm tốt của editorial system: shared primitives scale across roles.

## Pattern mới: EditorialRow component

Trong `components/ui/editorial/EditorialRow.jsx` đã có sẵn từ Phase 1. Cả
`QuestionBankPage` và 6 page therapist khác đều dùng nó qua `EditorialRowList`.

## Tests bổ sung (follow-up Phase 4)

| File | Tests |
|---|---|
| `features/questionBank/ui/QuestionBankPage.test.jsx` | 8/8 |
| `features/schedule/ui/SchedulePage.test.jsx` | 8/8 |

**Tổng tests toàn project: 605/607 pass** (2 pre-existing fail không liên quan).

## Liên kết
- Editorial primitives: `src/components/ui/editorial/` (9 components)
- Files đã redesign:
  - `src/features/schedule/ui/SchedulePage.jsx` (chrome only)
  - `src/features/questionBank/ui/QuestionBankPage.jsx` (full)
- Build: clean ✅
