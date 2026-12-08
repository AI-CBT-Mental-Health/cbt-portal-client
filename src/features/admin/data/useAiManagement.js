import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

const RESOURCE = 'ai/management'
const TOPUP_TERMINAL_STATUSES = new Set(['paid', 'expired', 'failed', 'refunded'])

export function useAiManagement({ pageToken, transactionPage = 1 } = {}) {
  return useQuery({
    queryKey: ['ai-management', { pageToken, transactionPage }],
    queryFn: async () => {
      const [balance, models, keys, usage, transactions] = await Promise.all([
        apiFetch(`${RESOURCE}/balance`),
        apiFetch(`${RESOURCE}/models`),
        apiFetch(`${RESOURCE}/keys`),
        apiFetch(`${RESOURCE}/usage`, {
          params: { days: 30, page_size: 20, page_token: pageToken },
        }),
        apiFetch(`${RESOURCE}/transactions`, { params: { page: transactionPage, page_size: 20 } }),
      ])
      return { balance, models, keys, usage, transactions }
    },
    staleTime: 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  })
}

export function useAiTopup(transactionId) {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['ai-management-topup', transactionId],
    queryFn: () => apiFetch(`${RESOURCE}/topup/${encodeURIComponent(transactionId)}`),
    enabled: Boolean(transactionId),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status && TOPUP_TERMINAL_STATUSES.has(status) ? false : 5000
    },
  })

  useEffect(() => {
    if (TOPUP_TERMINAL_STATUSES.has(query.data?.status)) {
      queryClient.invalidateQueries({ queryKey: ['ai-management'] })
    }
  }, [query.data, queryClient])

  return query
}

export function useAiSubscriptions(keyId) {
  return useQuery({
    queryKey: ['ai-management-subscriptions', keyId],
    queryFn: () => apiFetch(`${RESOURCE}/keys/${encodeURIComponent(keyId)}/subscriptions`),
    enabled: Boolean(keyId),
  })
}

export function useAiManagementActions() {
  const queryClient = useQueryClient()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['ai-management'] })
  const topup = useMutation({
    mutationFn: (amount) => apiFetch(`${RESOURCE}/topup`, { method: 'POST', body: { amount } }),
    retry: false,
    onSuccess: invalidate,
  })
  const subscribe = useMutation({
    mutationFn: ({ keyId, ...body }) =>
      apiFetch(`${RESOURCE}/keys/${encodeURIComponent(keyId)}/subscriptions`, {
        method: 'POST',
        body,
      }),
    retry: false,
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ai-management-subscriptions', variables.keyId] })
      invalidate()
    },
  })
  const unsubscribe = useMutation({
    mutationFn: ({ keyId, subscriptionId }) =>
      apiFetch(
        `${RESOURCE}/keys/${encodeURIComponent(keyId)}/subscriptions/${encodeURIComponent(subscriptionId)}`,
        { method: 'DELETE' },
      ),
    retry: false,
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ai-management-subscriptions', variables.keyId] })
      invalidate()
    },
  })
  return { topup, subscribe, unsubscribe }
}
