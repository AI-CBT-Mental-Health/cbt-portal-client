import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ChatKeySetupFlow } from './ChatKeySetupFlow'

const mocks = vi.hoisted(() => ({
  challenge: vi.fn(),
  generate: vi.fn(),
  post: vi.fn(),
  save: vi.fn(),
}))
vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/features/chat/domain/cryptoClient', () => ({
  bytesToBase64: () => 'key',
  generateKeypair: mocks.generate,
  getSetupChallenge: mocks.challenge,
  postSetup: mocks.post,
  savePrivateKey: mocks.save,
}))
beforeEach(() => {
  vi.clearAllMocks()
  mocks.challenge.mockResolvedValue({ mode: 'required' })
  mocks.generate.mockResolvedValue({
    mnemonic:
      'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
    keys: { x25519: {}, ed25519: {} },
    recoveryHash: new Uint8Array(32),
  })
  mocks.post.mockResolvedValue({ keyId: 'key-1' })
})
describe('ChatKeySetupFlow', () => {
  it('rejects invalid PIN without creating a key', async () => {
    render(<ChatKeySetupFlow userId="u1" />)
    fireEvent.change(screen.getByLabelText('Mã PIN 6 chữ số'), { target: { value: 'abc123' } })
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))
    expect(await screen.findByRole('alert')).toHaveTextContent('đúng 6 chữ số')
    expect(mocks.generate).not.toHaveBeenCalled()
  })
  it('accepts a pasted PIN and keeps only six digits in the OTP-style control', () => {
    render(<ChatKeySetupFlow userId="u1" />)
    const pin = screen.getByLabelText('Mã PIN 6 chữ số')
    fireEvent.change(pin, { target: { value: '01a234567' } })
    expect(pin).toHaveValue('012345')
    expect(pin).toHaveAttribute('inputmode', 'numeric')
    expect(pin).toHaveAttribute('type', 'password')
    fireEvent.change(pin, { target: { value: '01234' } })
    expect(pin).toHaveValue('01234')
  })
  it('rejects a mismatched PIN confirmation before generating keys', async () => {
    render(<ChatKeySetupFlow userId="u1" />)
    fireEvent.change(screen.getByLabelText('Mã PIN 6 chữ số'), { target: { value: '012345' } })
    fireEvent.change(screen.getByLabelText('Nhập lại mã PIN'), { target: { value: '012346' } })
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))
    expect(await screen.findByRole('alert')).toHaveTextContent('không khớp')
    expect(mocks.generate).not.toHaveBeenCalled()
  })
  it('confirms the six digit PIN, generates recovery characters and finishes after backup confirmation', async () => {
    render(<ChatKeySetupFlow userId="u1" />)
    fireEvent.change(screen.getByLabelText('Mã PIN 6 chữ số'), { target: { value: '012345' } })
    fireEvent.change(screen.getByLabelText('Nhập lại mã PIN'), { target: { value: '012345' } })
    fireEvent.click(screen.getByTestId('chat-key-setup-next'))
    expect(await screen.findByText('00000000-00000000-00000000-00000000')).toBeTruthy()
    expect(mocks.generate).toHaveBeenCalledWith('012345')
    expect(screen.getByRole('button', { name: 'Tải bộ mã khôi phục (.txt)' })).toBeTruthy()
    expect(screen.getByTestId('chat-key-setup-finish')).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByTestId('chat-key-setup-finish'))
    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith('u1', expect.anything(), 'key-1', '012345'),
    )
  })
})
