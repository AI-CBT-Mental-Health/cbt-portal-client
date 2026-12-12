import { Clock } from 'lucide-react'

import { describeAssignmentTiming } from '../domain/assignmentTiming'

import { Badge } from '@/components/ui'
import { formatDateTime } from '@/core/format'

/**
 * @file Mốc thời gian của một bài tập đã giao.
 *
 * Danh sách bài giao của một buổi thường có cả bài vừa giao lẫn bài giao từ
 * nhiều ngày trước; chỉ "Hạn nộp" không cho biết bài nào mới. Dòng này in
 * **thời điểm giao** (tuyệt đối + tương đối), mốc sửa gần nhất khi có, và nhãn
 * "Mới giao" cho bài trong 24 giờ đầu.
 *
 * @param {object} props
 * @param {{createdAt?: string|null, updatedAt?: string|null}} props.exercise
 * @param {string} [props.className]
 */
export function AssignmentTiming({ exercise, className }) {
  const timing = describeAssignmentTiming(exercise)
  if (!timing.assignedAt) return null

  return (
    <p
      className={['flex flex-wrap items-center gap-1.5 text-xs text-slate-500', className]
        .filter(Boolean)
        .join(' ')}
    >
      <Clock size={14} aria-hidden="true" />
      <span>Giao {formatDateTime(timing.assignedAt)}</span>
      {timing.assignedRelative && (
        <>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span title={formatDateTime(timing.assignedAt)}>{timing.assignedRelative}</span>
        </>
      )}
      {timing.updatedAt && (
        <>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span title={formatDateTime(timing.updatedAt)}>Sửa {timing.updatedRelative}</span>
        </>
      )}
      {timing.isNew && <Badge variant="brand">Mới giao</Badge>}
    </p>
  )
}
