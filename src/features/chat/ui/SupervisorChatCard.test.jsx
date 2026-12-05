import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SupervisorChatCard } from './SupervisorChatCard'

import { notify } from '@/components/ui/notify'

vi.mock('@/components/ui/notify', () => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    promise: vi.fn(),
    dismiss: vi.fn(),
  },
}))

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  setActiveThread: vi.fn(),
  navigate: vi.fn(),
}))

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useNavigate: () => mocks.navigate,
  }
})

vi.mock('@/stores/activeThreadStore', () => ({
  useActiveThreadStore: (select) => select({ setActiveThread: mocks.setActiveThread }),
}))

vi.mock('@/features/chat/data/useChatSocket', () => ({
  useCreateSupervisionThread: () => ({
    mutateAsync: mocks.mutateAsync,
    isPending: false,
  }),
}))

beforeEach(() => {
  vi.clearAllMocks()
  mocks.mutateAsync.mockResolvedValue({
    id: 'th-1',
    clientId: 'client-1',
    clientAlias: 'Bông',
  })
})

function renderCard(props = {}) {
  return render(
    <MemoryRouter>
      <SupervisorChatCard {...props} />
    </MemoryRouter>,
  )
}

describe('SupervisorChatCard', () => {
  it('opens the supervision thread and navigates to the client chat inbox', async () => {
    renderCard()
    fireEvent.click(screen.getByTestId('supervisor-chat-card-open'))
    await waitFor(() =>
      expect(mocks.setActiveThread).toHaveBeenCalledWith({
        threadId: 'th-1',
        clientId: 'client-1',
        clientAlias: 'Bông',
      }),
    )
    expect(mocks.navigate).toHaveBeenCalledWith('/client/chat')
    expect(notify.error).not.toHaveBeenCalled()
  })

  it('notifies the API error and stays in place when the thread cannot be opened', async () => {
    mocks.mutateAsync.mockRejectedValueOnce(new Error('Chưa hoàn tất đánh giá ban đầu.'))
    renderCard()
    fireEvent.click(screen.getByTestId('supervisor-chat-card-open'))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Chưa hoàn tất đánh giá ban đầu\./)
    expect(mocks.navigate).not.toHaveBeenCalled()
    expect(mocks.setActiveThread).not.toHaveBeenCalled()
  })

  it('notifies the API error from the compact variant too', async () => {
    mocks.mutateAsync.mockRejectedValueOnce(new Error('Không mở được kênh giám sát.'))
    renderCard({ compact: true })
    fireEvent.click(screen.getByTestId('supervisor-chat-card-compact'))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không mở được kênh giám sát\./)
    expect(mocks.navigate).not.toHaveBeenCalled()
  })
})
