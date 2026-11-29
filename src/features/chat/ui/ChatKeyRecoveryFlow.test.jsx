import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'

import { ChatKeyRecoveryFlow } from './ChatKeyRecoveryFlow'

const mocks = vi.hoisted(() => ({ recover: vi.fn(), post: vi.fn(), save: vi.fn() }))
vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/features/chat/domain/cryptoClient', () => ({
  bytesToBase64: () => 'key',
  recoverKeypair: mocks.recover,
  postRecovery: mocks.post,
  savePrivateKey: mocks.save,
}))

describe('recovery file upload', () => {
  it('reads a local text file and restores with the original PIN', async () => {
    mocks.recover.mockResolvedValue({ keys: { x25519: {} }, recoveryHash: new Uint8Array(32) })
    mocks.post.mockResolvedValue({ keyId: 'restored' })
    render(<ChatKeyRecoveryFlow userId="user1" />)
    const file = new File([], 'backup.txt', { type: 'text/plain' })
    file.text = async () => 'CBT-E2E-RECOVERY-V1\n00000000-00000000-00000000-00000000\n'
    fireEvent.change(screen.getByLabelText('Tệp bộ mã khôi phục (.txt)'), {
      target: { files: [file] },
    })
    expect(await screen.findByText('Đã nhận bộ mã khôi phục.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('PIN 6 số hoặc mật khẩu cũ'), {
      target: { value: '012345' },
    })
    fireEvent.click(screen.getByTestId('chat-key-recovery-submit'))
    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith('user1', expect.anything(), 'restored', '012345'),
    )
    expect(mocks.recover).toHaveBeenCalledWith(
      'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
      '012345',
    )
  })
  it('rejects invalid files before recovery', async () => {
    render(<ChatKeyRecoveryFlow userId="user1" />)
    fireEvent.change(screen.getByLabelText('Tệp bộ mã khôi phục (.txt)'), {
      target: { files: [new File(['invalid'], 'backup.exe')] },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('Chọn tệp .txt')
    expect(screen.getByTestId('chat-key-recovery-submit')).toBeDisabled()
  })
})
