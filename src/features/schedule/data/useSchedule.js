import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'
import { useScheduleStore } from '@/stores/scheduleStore'

/**
 * @file Schedule data hooks.
 */

const RESOURCE = 'schedule'

export function useSchedule() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: () => apiFetch(RESOURCE),
    staleTime: 30 * 1000,
  })
}

export function useRecurringRules() {
  return useQuery({
    queryKey: [RESOURCE, 'rules'],
    queryFn: async () => {
      const data = await apiFetch(RESOURCE)
      return data.recurringRules || []
    },
    staleTime: 60 * 60 * 1000,
  })
}

/**
 * Hook đọc danh sách buổi hẹn ĐÃ ĐƯỢC NẠP vào store, ở bất kỳ trang nào.
 *
 * VÌ SAO CẦN:
 * `useScheduleStore` là singleton khởi tạo `sessions: []`; seed (`setSeed`) chỉ
 * được gọi trong `SchedulePage` và `AvailabilityTab`. Các trang chỉ đọc store mà
 * không nạp (ví dụ `/therapist/clients`) nên luôn thấy 0 buổi hẹn → hồ sơ
 * bệnh nhân báo "Chưa có buổi học nào" dù lịch có dữ liệu.
 *
 * Hook này tự nạp seed 1 lần rồi trả về mảng đã hợp nhất overlay, nên mọi màn
 * hình đều thấy cùng 1 nguồn sự thật.
 *
 * @returns {{sessions: object[], isLoading: boolean}}
 */
export function useScheduleSessions() {
  const { data, isLoading } = useSchedule()
  const sessions = useScheduleStore((s) => s.sessions)
  const seed = useScheduleStore((s) => s.seed)
  const setSeed = useScheduleStore((s) => s.setSeed)

  useEffect(() => {
    // Chỉ nạp khi store chưa có seed: `setSeed` hợp nhất lại overlay mỗi lần
    // gọi nên tránh chạy vô hạn khi query refetch.
    if (data?.sessions && !seed) setSeed(data)
  }, [data, seed, setSeed])

  return { sessions, isLoading }
}