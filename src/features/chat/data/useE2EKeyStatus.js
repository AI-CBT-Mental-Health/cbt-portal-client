/**
 * @file useE2EKeyStatus — trạng thái khoá E2E của chính người dùng, dùng trong
 * khung chat (không cần trang riêng).
 *
 * Trả về 3 mức:
 * - `none`      — chưa thiết lập khoá E2E.
 * - `locked`    — đã có khoá (server hoặc vault local) nhưng private key chưa
 *                 mở khoá trong RAM.
 * - `ready`     — khoá đã có và vault đang mở.
 *
 * @see features/chat/ui/ChatKeyPanel.jsx
 */
import { useCallback, useEffect, useState } from 'react'

import { apiFetch } from '@/core/http/httpClient'
import { hasVault, isVaultUnlocked } from '@/features/chat/domain/keyVault'

/**
 * @typedef {'none'|'locked'|'ready'} KeyStatus
 * @typedef {{status: KeyStatus, hasServerKey: boolean, hasLocalVault: boolean, isLoading: boolean}} KeyStatusState
 */

const INITIAL = /** @type {KeyStatusState} */ ({
  status: 'none',
  hasServerKey: false,
  hasLocalVault: false,
  isLoading: true,
})

/**
 * @param {string|null|undefined} userId
 * @returns {{state: KeyStatusState, refresh: () => void}}
 */
export function useE2EKeyStatus(userId) {
  const [state, setState] = useState(INITIAL)
  const [token, setToken] = useState(0)

  /** Chạy lại việc dò trạng thái (sau setup / unlock / rotate). */
  const refresh = useCallback(() => setToken((n) => n + 1), [])

  useEffect(() => {
    if (!userId) return undefined
    let cancelled = false

    // Không setState đồng bộ trong effect (tránh cascading render) — chỉ set
    // trong callback bất đồng bộ.
    Promise.resolve()
      .then(async () => {
        const [server, local] = await Promise.all([fetchServerHasKey(), localHasVault(userId)])
        const unlocked = isVaultUnlocked(userId)
        const status = unlocked ? 'ready' : server || local ? 'locked' : 'none'
        return { status, hasServerKey: server, hasLocalVault: local }
      })
      .then((next) => {
        if (cancelled) return
        setState({ ...next, isLoading: false })
      })
      .catch(() => {
        if (cancelled) return
        setState({ ...INITIAL, isLoading: false })
      })

    return () => {
      cancelled = true
    }
  }, [userId, token])

  return { state, refresh }
}

/** @returns {Promise<boolean>} */
async function fetchServerHasKey() {
  try {
    const data = await apiFetch('/crypto/me', { method: 'GET' })
    return Boolean(data?.hasKey)
  } catch {
    return false
  }
}

/** @param {string} userId @returns {Promise<boolean>} */
async function localHasVault(userId) {
  try {
    return await hasVault(userId)
  } catch {
    return false
  }
}
