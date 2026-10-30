import { daysUntilDue } from '@/features/exercises/domain/exercises'

/**
 * @file assignments — phân nhóm và chọn bài quiz cần làm tiếp theo.
 *
 * Status khớp BE: `assigned | in_progress | completed`. Hạn nộp tính theo ngày
 * lịch (xem `daysUntilDue`) nên "hôm nay" không bị lệch múi giờ.
 */

const isCompleted = (a) => a.status === 'completed'

/** Mốc sắp xếp: bài không có hạn đi sau mọi bài có hạn. */
const dueKey = (a, now) => daysUntilDue(a.dueDate, now) ?? Number.POSITIVE_INFINITY

/**
 * @param {Array<object>} assignments
 * @param {Date} [now]
 * @returns {{ next: object | null, rest: object[], completed: object[], total: number }}
 *   `next` là bài chưa xong có hạn gần nhất (quá hạn xếp trước), `rest` là các
 *   bài chưa xong còn lại theo cùng thứ tự, `completed` mới nộp nhất lên đầu.
 */
export function organizeAssignments(assignments, now = new Date()) {
  const list = Array.isArray(assignments) ? assignments : []
  const active = list.filter((a) => !isCompleted(a)).sort((a, b) => dueKey(a, now) - dueKey(b, now))
  const completed = list
    .filter(isCompleted)
    .sort((a, b) =>
      String(b.completedAt ?? b.dueDate ?? '').localeCompare(
        String(a.completedAt ?? a.dueDate ?? ''),
      ),
    )

  return {
    next: active[0] ?? null,
    rest: active.slice(1),
    completed,
    total: list.length,
  }
}
