/**
 * @file ChatKeyDialog.test — tab mặc định theo trạng thái khoá.
 *
 * Bảo đảm:
 * - Chưa có khoá → mở tab thiết lập.
 * - Đã có khoá nhưng khoá chưa mở → mở tab mở khoá.
 * - Khoá sẵn sàng → mở tab xoay khoá.
 * - Thiết lập xong (none → ready) KHÔNG nhảy sang tab xoay khoá.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ChatKeyDialog } from './ChatKeyDialog'

const useE2EKeyStatus = vi.fn()

vi.mock('@/features/chat/data/useE2EKeyStatus', () => ({
  useE2EKeyStatus: (...args) => useE2EKeyStatus(...args),
}))
vi.mock('./ChatKeySetupFlow', () => ({
  ChatKeySetupFlow: ({ onDone }) => (
    <button type="button" data-testid="mock-setup-done" onClick={() => onDone?.()}>
      done
    </button>
  ),
}))
vi.mock('./ChatKeyRecoveryFlow', () => ({
  ChatKeyRecoveryFlow: () => <div data-testid="mock-recover" />,
}))
vi.mock('./ChatKeyRotationFlow', () => ({
  ChatKeyRotationFlow: () => <div data-testid="mock-rotate" />,
}))
vi.mock('./ChatUnlockGate', () => ({
  ChatUnlockGate: ({ missingLocalVault }) => (
    <div data-testid="mock-unlock" data-missing-vault={String(missingLocalVault)} />
  ),
}))

function mockStatus(status) {
  useE2EKeyStatus.mockReturnValue({
    state: {
      status,
      isLoading: false,
      hasServerKey: status !== 'none',
      hasLocalVault: status !== 'none',
    },
    refresh: vi.fn(),
  })
}

function renderDialog() {
  return render(<ChatKeyDialog open onOpenChange={vi.fn()} userId="u-1" onKeyReady={vi.fn()} />)
}

describe('ChatKeyDialog', () => {
  beforeEach(() => {
    useE2EKeyStatus.mockReset()
  })

  it('chưa có khoá → tab thiết lập', () => {
    mockStatus('none')
    renderDialog()

    expect(screen.getByTestId('chat-key-tab-setup').getAttribute('aria-selected')).toBe('true')
    expect(screen.getByTestId('mock-setup-done')).toBeTruthy()
  })

  it('có khoá nhưng chưa mở → tab mở khoá', () => {
    mockStatus('locked')
    renderDialog()

    expect(screen.getByTestId('chat-key-tab-unlock').getAttribute('aria-selected')).toBe('true')
    expect(screen.getByTestId('mock-unlock')).toBeTruthy()
  })

  it('passes the missing local vault state to the unlock gate', () => {
    useE2EKeyStatus.mockReturnValue({
      state: { status: 'locked', isLoading: false, hasServerKey: true, hasLocalVault: false },
      refresh: vi.fn(),
    })
    renderDialog()
    expect(screen.getByTestId('mock-unlock')).toHaveAttribute('data-missing-vault', 'true')
  })

  it('khoá sẵn sàng → tab xoay khoá', () => {
    mockStatus('ready')
    renderDialog()

    expect(screen.getByTestId('chat-key-tab-rotate').getAttribute('aria-selected')).toBe('true')
  })

  it('thiết lập xong (none → ready) vẫn ở lại tab thiết lập', () => {
    mockStatus('none')
    const view = renderDialog()

    // Hoàn tất thiết lập: flow gọi onDone → dialog ghim tab hiện tại.
    fireEvent.click(screen.getByTestId('mock-setup-done'))

    mockStatus('ready')
    view.rerender(<ChatKeyDialog open onOpenChange={vi.fn()} userId="u-1" onKeyReady={vi.fn()} />)

    expect(screen.getByTestId('chat-key-tab-setup').getAttribute('aria-selected')).toBe('true')
  })

  it('người dùng tự chọn tab thì tôn trọng lựa chọn', () => {
    mockStatus('ready')
    renderDialog()

    fireEvent.click(screen.getByTestId('chat-key-tab-recover'))

    expect(screen.getByTestId('chat-key-tab-recover').getAttribute('aria-selected')).toBe('true')
    expect(screen.getByTestId('mock-recover')).toBeTruthy()
  })
})
