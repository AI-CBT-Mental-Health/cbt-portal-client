import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { io } from 'socket.io-client'

import { toast } from '@/app/providers/toastStore'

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
