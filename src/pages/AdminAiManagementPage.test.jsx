import { renderToString } from 'react-dom/server'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminAiManagementPage } from './AdminAiManagementPage'

const state = vi.hoisted(() => ({ value: {}, topup: {}, subscriptions: {}, actions: {} }))
vi.mock('@/features/admin/data/useAiManagement', () => ({
  useAiManagement: () => state.value,
  useAiTopup: () => state.topup,
  useAiSubscriptions: () => state.subscriptions,
  useAiManagementActions: () => state.actions,
}))
beforeEach(() => {
  state.value = {
    data: {
      keys: [{ id: 'key-1', name: 'Server' }],
      models: [{ model_id: 'model-1', name: 'Model A', provider_id: 'provider-1' }],
    },
    refetch: vi.fn(),
  }
  state.topup = {}
  state.subscriptions = { data: [{ id: 'sub-1', alias: 'intake' }] }
  state.actions = {
    topup: {
      mutateAsync: vi
        .fn()
        .mockResolvedValue({
          transaction_id: 'deposit-1',
          amount: 100000,
          status: 'pending',
          qr_image_url: 'https://qr.sepay.vn/img?acc=123',
          transfer_content: 'deposit-1',
        }),
    },
    subscribe: { mutateAsync: vi.fn().mockResolvedValue({}) },
    unsubscribe: { mutateAsync: vi.fn().mockResolvedValue({}) },
  }
})

describe('AdminAiManagementPage', () => {
  it('creates a topup and shows transfer QR and details', async () => {
    render(<AdminAiManagementPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Nạp tiền' }))
    fireEvent.change(screen.getByLabelText('Số tiền (VND)'), { target: { value: '100000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Tạo mã QR' }))
    await waitFor(() => expect(state.actions.topup.mutateAsync).toHaveBeenCalledWith(100000))
    expect(await screen.findByRole('img', { name: 'Mã QR chuyển khoản' })).toHaveAttribute(
      'src',
      'https://qr.sepay.vn/img?acc=123',
    )
    expect(screen.getByText('deposit-1')).toBeInTheDocument()
  })

  it('subscribes a marketplace model for the selected key', async () => {
    render(<AdminAiManagementPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Quản lý model Server' }))
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký Model A' }))
    await waitFor(() =>
      expect(state.actions.subscribe.mutateAsync).toHaveBeenCalledWith({
        keyId: 'key-1',
        provider_id: 'provider-1',
        model_id: 'model-1',
        alias: 'model-1',
      }),
    )
  })

  it('shows topup errors without hiding the form', async () => {
    state.actions.topup.mutateAsync.mockRejectedValue(new Error('Không tạo được yêu cầu'))
    render(<AdminAiManagementPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Nạp tiền' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tạo mã QR' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Không tạo được yêu cầu')
  })
  it('shows usage totals and wallet history instead of counting only loaded records', () => {
    state.value = {
      data: {
        balance: { balance: 48215 },
        keys: [],
        models: [],
        usage: { data: [], total_count: 85 },
        transactions: {
          data: [{ id: 'deposit-1', status: 'paid', amount_paid: 100000 }],
          total_count: 1,
        },
      },
      refetch: vi.fn(),
    }
    const html = renderToString(<AdminAiManagementPage />)
    expect(html).toContain('85')
    expect(html).toContain('deposit-1')
    expect(html).toContain('Lịch sử nạp tiền')
  })

  it('does not claim a connection before data is available', () => {
    state.value = { isLoading: true, isFetching: true, refetch: vi.fn() }
    expect(renderToString(<AdminAiManagementPage />)).not.toContain('Đã kết nối')
  })
})
