import { useEffect, useState } from 'react'

import { decryptIncomingMessage, pickSendStrategy } from './useE2EChat'

import { apiFetch } from '@/core/http/httpClient'
import { matchInboxMessages } from '@/features/chat/domain/inboxSearch'
import { useAuthStore } from '@/stores/authStore'

export function useInboxMessageSearch(threads, query) {
  const userId = useAuthStore((s) => s.user?.id)
  const [result, setResult] = useState(null)
  const threadKey = threads.map((thread) => `${thread.id}:${thread.lastMessageAt || ''}`).join('|')

  useEffect(() => {
    if (!query || !userId) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      const matches = {}
      let locked = false
      let failed = false
      // Keep network and decryption work bounded to one conversation at a time.
      for (const thread of threads) {
        if (controller.signal.aborted) return
        try {
          let cursor = null
          let strategy = null
          do {
            const page = await apiFetch(
              `/chat/threads/${encodeURIComponent(thread.id)}/messages?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
              { signal: controller.signal },
            )
            if (controller.signal.aborted) return
            const readable = []
            for (const message of page.messages || []) {
              if (message.ciphertext && message.nonce) {
                strategy ??= await pickSendStrategy(thread, userId)
                const body = decryptIncomingMessage(message, strategy, userId, message.wrap)
                if (body == null) {
                  if (strategy.kind === 'locked' || strategy.kind === 'pending') locked = true
                  else failed = true
                } else readable.push({ ...message, searchableBody: body })
              } else readable.push(message)
            }
            const matched = matchInboxMessages(readable, query)
            if (matched.length && !matches[thread.id])
              matches[thread.id] = matched[0].searchableBody ?? matched[0].body
            cursor = page.nextCursor || null
          } while (cursor && !matches[thread.id] && !controller.signal.aborted)
        } catch {
          if (controller.signal.aborted) return
          failed = true
        }
        setResult({
          query,
          userId,
          threadKey,
          matches: { ...matches },
          locked,
          failed,
          loading: true,
        })
      }
      if (!controller.signal.aborted)
        setResult({ query, userId, threadKey, matches, locked, failed, loading: false })
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
    // The key captures changes relevant to history, not pagination object identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, userId, threadKey])

  if (!query || !userId) return { matches: {}, loading: false }
  if (result?.query !== query || result?.userId !== userId || result?.threadKey !== threadKey) {
    return { matches: {}, loading: true }
  }
  return result
}
