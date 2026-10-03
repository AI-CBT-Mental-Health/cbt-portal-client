import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Data hooks cho HomePage sections.
 * Mỗi hook trả về array các items từ mock data.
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
      const data = await apiFetch('stats')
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
