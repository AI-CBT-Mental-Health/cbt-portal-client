import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { io } from 'socket.io-client'

import { toast } from '@/app/providers/toastStore'

/**
 * Query keys bị vô hiệu hoá khi có sự kiện bài tập.
 * - `learning`  → danh sách bài tập trong workspace học (useLearning).
 * - `exercises` → danh sách bài nộp cần chấm (useSubmissions).
 * - `homework`  → bài tập của chính bệnh nhân (useMyHomework).
 */
const EXERCISE_QUERY_KEYS = [['learning'], ['exercises'], ['homework']]

/**
 * Tên bài tập trong payload notification (BE gửi `title` hoặc `exerciseTitle`).
 * @returns {string|null}
 */
function exerciseTitle(data) {
  const title = data?.title || data?.exerciseTitle
  return typeof title === 'string' && title.trim() ? title.trim() : null
}

export function useAppointmentNotifications(userId) {
  const cache = useQueryClient()
  useEffect(() => {
    if (!userId) return undefined
    const socket = io(window.location.origin, {
      path: '/chat',
      withCredentials: true,
      transports: ['polling', 'websocket'],
    })
    socket.on('notification:in_app', (notification) => {
      if (notification.eventType === 'exercise_updated') {
        const title = exerciseTitle(notification.data)
        toast.info(
          title
            ? `Bài tập "${title}" đã được cập nhật.`
            : 'Bài tập của bạn vừa được cập nhật.',
        )
        for (const queryKey of EXERCISE_QUERY_KEYS)
          cache.invalidateQueries({ queryKey })
        return
      }
      if (notification.eventType === 'exercise_cancelled') {
        const title = exerciseTitle(notification.data)
        toast.info(
          title
            ? `Bài tập "${title}" đã bị hủy.`
            : 'Bài tập của bạn đã bị hủy.',
        )
        for (const queryKey of EXERCISE_QUERY_KEYS)
          cache.invalidateQueries({ queryKey })
        return
      }
      if (notification.eventType === 'enrollment_cancelled') {
        toast.info(
          'Khách hàng đã hủy chương trình điều trị. Xem lý do trong chương trình của khách hàng.',
        )
        for (const key of ['learning', 'schedule', 'dashboard', 'chat'])
          cache.invalidateQueries({ queryKey: [key] })
        return
      }
      if (notification.eventType === 'session_cancelled') {
        const date = notification.data?.scheduledAt
        toast.info(
          `Lịch hẹn${date ? ` lúc ${new Date(date).toLocaleString('vi-VN')}` : ''} đã bị hủy. ${notification.data?.reason || ''}`,
        )
        for (const key of ['learning', 'schedule', 'dashboard', 'learning-room', 'notifications'])
          cache.invalidateQueries({ queryKey: [key] })
        return
      }
      if (notification.eventType !== 'session_confirmed') return
      const date = notification.data?.scheduledAt
      toast.info(
        date
          ? `Bạn có lịch hẹn mới: ${new Date(date).toLocaleString('vi-VN')}`
          : 'Bạn có lịch hẹn mới với tham vấn viên.',
      )
      cache.invalidateQueries({ queryKey: ['learning'] })
      cache.invalidateQueries({ queryKey: ['schedule'] })
      cache.invalidateQueries({ queryKey: ['dashboard'] })
    })
    return () => {
      socket.disconnect()
    }
  }, [userId, cache])
}
