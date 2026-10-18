import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Data hooks cho HomePage sections — đọc từ content endpoints của BE.
 *
 * Mỗi hook trả về mảng items đã tách khỏi envelope `{ key: [...] }` để
 * component không phải biết tên key.
 *
 * VÌ SAO `useStats` dùng `/dashboard/stats` chứ không phải `/stats`:
 * BE có cả 2 route trỏ cùng bảng `platform_stats`. Route `/dashboard/*` là
 * bền về sau (nếu sau này số liệu marketing tính theo ngày thì chỉ đổi route
 * dashboard), còn `/stats` đứng ở root content sẽ bị lẫn với
 * `/dashboard/client`, `/dashboard/therapist` khi đọc.
 */

const STALE = 5 * 60 * 1000

export function usePartners() {
  return useQuery({
    queryKey: ['partners'],
    queryFn: async () => {
      const data = await apiFetch('partners')
      return data.partners || []
    },
    staleTime: STALE,
  })
}

export function useStats() {
  return useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const data = await apiFetch('dashboard/stats')
      return data.stats || []
    },
    staleTime: STALE,
  })
}

export function useHowItWorks() {
  return useQuery({
    queryKey: ['how-it-works'],
    queryFn: async () => {
      const data = await apiFetch('how-it-works')
      return data.steps || []
    },
    staleTime: STALE,
  })
}

export function useCourses() {
  return useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const data = await apiFetch('courses')
      return data.courses || []
    },
    staleTime: STALE,
  })
}

export function useTestimonials() {
  return useQuery({
    queryKey: ['testimonials'],
    queryFn: async () => {
      const data = await apiFetch('testimonials')
      return data.testimonials || []
    },
    staleTime: STALE,
  })
}

export function useFaqs() {
  return useQuery({
    queryKey: ['faqs'],
    queryFn: async () => {
      const data = await apiFetch('faq')
      return data.faqs || []
    },
    staleTime: STALE,
  })
}

/**
 * Video giới thiệu trên landing. Endpoint `GET /home-videos` trả về
 * `{ video: {...} | null }` — null khi admin chưa cấu hình.
 *
 * `video` chứa `embedUrl` chuẩn do server sinh ra (YouTube/Vimeo embed URL,
 * hoặc Cloudinary URL cho upload). FE chỉ paste `video.embedUrl` vào
 * `<iframe src>` — KHÔNG tự parse URL.
 */
export function useHomeVideo() {
  return useQuery({
    queryKey: ['home-video'],
    queryFn: async () => {
      const data = await apiFetch('home-videos')
      return data.video || null
    },
    staleTime: STALE,
  })
}