import { useMemo, useState } from 'react'

import { useScheduleSessions } from './useSchedule'

import { useMyHomework } from '@/features/exercises/data/useMyHomework'

/**
 * @file useClientSessions — gom "Buổi sắp tới / Buổi đã hoàn thành / Bài
 * tập cần làm" cho trang `/client/sessions`.
 *
 * TẠI SAO KHÔNG MỞ RỘNG BE: endpoint `GET /schedule/sessions` đã trả ALL
 * sessions của client (BE tự lọc theo `req.user.id`), và `GET /exercises` +
 * `GET /quizzes/assignments` đã trả các bài được gán. Tách 3 mảng là việc
 * 1 lần — chỉ phục vụ 1 trang — nên làm phía client cho gọn, không thêm
 * endpoint BE chỉ để gom. Bài giao (exercise + quiz) đã được chuẩn hoá về
 * 1 shape bởi `useMyHomework`.
 *
 * LOGIC PHÂN LOẠI:
 *  - Upcoming = scheduledAt >= now AND status ∈ {scheduled, proposed, in_progress}
 *    sort ASC, lấy 1 session đầu (gần nhất). UI chỉ hiện "buổi tiếp theo"
 *    nên slice(0, 1) là đủ — phòng khi sau này muốn hiện nhiều thì đổi slice.
 *  - History = status === 'completed', sort DESC (mới nhất lên đầu).
 *  - Homework = bài được giao với status ∈ {assigned, in_progress}
 *    (chưa nộp + đang làm). Status `submitted`/`graded` đã xong thì không hiện,
 *    `overdue` không tồn tại trong enum DB nhưng nếu BE trả về thì cũng bỏ.
 *
 *  `cancelled`/`no-show` bị loại khỏi cả upcoming lẫn history vì:
 *  - Cancelled: buổi bị huỷ → không tính "sắp tới".
 *  - No-show: bệnh nhân không đến → về lâm sàng là 1 sự cố, không phải buổi
 *    thành công, không nên nằm trong "đã hoàn thành".
 */

const UPCOMING_STATUSES = new Set(['scheduled', 'proposed', 'in_progress'])
const HOMEWORK_STATUSES = new Set(['assigned', 'in_progress'])

/**
 * @returns {{
 *   upcoming: object[],
 *   history: object[],
 *   homework: object[],
 *   isLoading: boolean,
 *   isError: boolean
 * }}
 */
export function useClientSessions() {
  const { sessions, isLoading, isError } = useScheduleSessions()
  const { homework: allHomework, isLoading: hwLoading, isError: hwError } = useMyHomework()

  // Chuẩn hoá: mock trong test có thể thiếu field boolean, force về false để
  // caller luôn nhận đúng 2 giá trị true/false.
  const sessionsError = Boolean(isError)
  const quizError = Boolean(hwError)
  const sessionsLoading = Boolean(isLoading)
  const quizLoading = Boolean(hwLoading)

  // Mốc thời gian "hiện tại" — tính 1 lần lúc mount component. Các useMemo
  // bên dưới dùng giá trị này thay vì Date.now() trực tiếp (Date.now() là
  // impure function, gọi trong render bị ESLint react-hooks cảnh báo).
  // useState initializer chỉ chạy 1 lần nên an toàn.
  const [now] = useState(() => Date.now())

  const upcoming = useMemo(() => {
    return sessions
      .filter((s) => {
        if (!UPCOMING_STATUSES.has(s.status)) return false
        const ts = s.scheduledAt ? new Date(s.scheduledAt).getTime() : 0
        return ts >= now
      })
      .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
      .slice(0, 1)
  }, [sessions, now])

  const history = useMemo(() => {
    return sessions
      .filter((s) => s.status === 'completed')
      .sort((a, b) => new Date(b.scheduledAt) - new Date(a.scheduledAt))
  }, [sessions])

  const homework = useMemo(() => {
    return (allHomework || []).filter((a) => HOMEWORK_STATUSES.has(a.status))
  }, [allHomework])

  return {
    upcoming,
    history,
    homework,
    isLoading: sessionsLoading || quizLoading,
    isError: sessionsError || quizError,
  }
}
