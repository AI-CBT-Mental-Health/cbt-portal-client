/**
 * Q1 D+ Race hooks — tao race + xem race status (real-time qua WS).
 *
 * ADR-002 §3.1:
 *  - useRequestRace()  — POST /connection-requests/race, tra ve raceGroupId
 *  - useRaceStatus()   — GET /connection-requests/race/:id (polling moi 5s
 *                         hoac WS notification neu co)
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { apiFetch } from '@/core/http/httpClient'

const RESOURCE = 'race'

export function useRequestRace() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (/** @type {{ top3CounselorIds: string[], message?: string, proposedAt?: string }} */ input) => {
      const res = await apiFetch('/connection-requests/race', {
        method: 'POST',
        body: JSON.stringify(input),
      })
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [RESOURCE] })
    },
  })
}

export function useRaceStatus(raceGroupId) {
  return useQuery({
    queryKey: [RESOURCE, raceGroupId],
    queryFn: async () => {
      const res = await apiFetch(`/connection-requests/race/${raceGroupId}`)
      return res.json()
    },
    enabled: !!raceGroupId,
    refetchInterval: (query) => {
      // Polling 5s neu race con pending, 0 neu da co ket qua
      const data = query.state.data
      if (!data) return 5000
      const hasPending = data.requests?.some((r) => r.status === 'pending')
      return hasPending ? 5000 : false
    },
  })
}

/**
 * Hook tinh thoi gian con lai den race timeout.
 * Tra ve milliseconds con lai (negative neu da timeout).
 */
export function useRaceCountdown(expiresAt) {
  const [remaining, setRemaining] = useState(() =>
    expiresAt ? new Date(expiresAt).getTime() - Date.now() : 0,
  )

  useEffect(() => {
    if (!expiresAt) return
    const update = () => {
      setRemaining(new Date(expiresAt).getTime() - Date.now())
    }
    update()
    const interval = setInterval(update, 1000)
    return () => clearInterval(interval)
  }, [expiresAt])

  if (remaining <= 0) return { expired: true, formatted: '00:00:00' }
  const hours = Math.floor(remaining / 3_600_000)
  const minutes = Math.floor((remaining % 3_600_000) / 60_000)
  const seconds = Math.floor((remaining % 60_000) / 1000)
  return {
    expired: false,
    formatted: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
  }
}
