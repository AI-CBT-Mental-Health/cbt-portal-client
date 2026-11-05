/**
 * @file EscrowDisclosureGate.test — màn hình công bố giám sát (escrow).
 *
 * Bảo đảm:
 * - Đã chấp nhận → KHÔNG hiện màn hình.
 * - Chưa chấp nhận → hiện modal với đúng nội dung công bố.
 * - Bấm "Đồng ý" → gọi POST /account/escrow-disclosure rồi đóng modal.
 * - Lỗi ghi nhận → hiện lỗi, KHÔNG đóng modal.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { EscrowDisclosureGate } from './EscrowDisclosureGate.jsx'

const apiFetch = vi.fn()

vi.mock('@/core/http/httpClient', () => ({
  apiFetch: (...args) => apiFetch(...args),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('EscrowDisclosureGate', () => {
  it('đã chấp nhận → không hiện màn hình công bố', async () => {
    apiFetch.mockResolvedValue({ accepted: true, acceptedAt: '2026-01-01T00:00:00.000Z' })

    render(<EscrowDisclosureGate enabled />)

    await waitFor(() => expect(apiFetch).toHaveBeenCalled())
    expect(screen.queryByTestId('escrow-disclosure-dialog')).toBeNull()
  })

  it('chưa chấp nhận → hiện modal với nội dung công bố đầy đủ', async () => {
    apiFetch.mockResolvedValue({ accepted: false, acceptedAt: null })

    render(<EscrowDisclosureGate enabled />)

    const dialog = await screen.findByTestId('escrow-disclosure-dialog')
    expect(dialog.textContent).toContain('Tin nhắn của bạn được mã hoá đầu-cuối')
    expect(dialog.textContent).toContain('giám sát viên được phân công có thể xem')
    expect(dialog.textContent).toContain('mọi lần truy cập đều được ghi nhận ký')
  })

  it('bấm đồng ý → POST rồi đóng modal', async () => {
    apiFetch.mockResolvedValueOnce({ accepted: false, acceptedAt: null })
    apiFetch.mockResolvedValueOnce({ accepted: true, acceptedAt: '2026-02-02T00:00:00.000Z' })
    const onAccepted = vi.fn()

    render(<EscrowDisclosureGate enabled onAccepted={onAccepted} />)

    const acceptBtn = await screen.findByTestId('escrow-disclosure-accept')
    fireEvent.click(acceptBtn)

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/account/escrow-disclosure', { method: 'POST' }),
    )
    await waitFor(() => expect(screen.queryByTestId('escrow-disclosure-dialog')).toBeNull())
    expect(onAccepted).toHaveBeenCalledTimes(1)
  })

  it('lỗi ghi nhận → hiện lỗi và GIỮ modal', async () => {
    apiFetch.mockResolvedValueOnce({ accepted: false, acceptedAt: null })
    apiFetch.mockRejectedValueOnce(new Error('Mạng lỗi'))

    render(<EscrowDisclosureGate enabled />)

    const acceptBtn = await screen.findByTestId('escrow-disclosure-accept')
    fireEvent.click(acceptBtn)

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Mạng lỗi'))
    expect(screen.getByTestId('escrow-disclosure-dialog')).toBeTruthy()
  })

  it('disabled → không gọi API, không hiện gì', async () => {
    apiFetch.mockResolvedValue({ accepted: false, acceptedAt: null })

    render(<EscrowDisclosureGate enabled={false} />)

    await waitFor(() => expect(apiFetch).not.toHaveBeenCalled())
    expect(screen.queryByTestId('escrow-disclosure-dialog')).toBeNull()
  })
})
