import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { SendCurriculumDialog } from './SendCurriculumDialog'

vi.mock('@/stores/authStore', () => ({ useAuthStore: (select) => select({ user: { id: 't1' } }) }))
vi.mock('@/stores/activeThreadStore', () => ({
  useActiveThreadStore: (select) => select({ setActiveThread: vi.fn() }),
}))
vi.mock('@/features/clients/data/useMyClients', () => ({
  useMyClients: () => ({
    clients: [
      { id: 'client-001', nickname: 'Bông', uniqueCode: '@bong-a', assignedCounselorId: 't1' },
      { id: 'client-002', nickname: 'Bông', uniqueCode: '@bong-b', assignedCounselorId: 't1' },
    ],
  }),
}))
vi.mock('@/features/chat/data/useChatSocket', () => ({ useChatThreads: () => ({ threads: [] }) }))
vi.mock('@/features/chat/data/useSystemEvents', () => ({
  useAddSystemEvent: () => ({ mutateAsync: vi.fn() }),
}))

function open() {
  render(
    <MemoryRouter>
      <SendCurriculumDialog course={{ id: 'c1', title: 'CBT' }} onClose={vi.fn()} />
    </MemoryRouter>,
  )
  HTMLElement.prototype.scrollIntoView = vi.fn()
  fireEvent.click(screen.getByRole('combobox'))
}
describe('SendCurriculumDialog recipient search', () => {
  it('distinguishes duplicate nicknames by identity code', () => {
    open()
    expect(screen.getByRole('option', { name: /Bông · @bong-a/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Bông · @bong-b/ })).toBeInTheDocument()
  })
  it('locks the recipient to the client whose treatment page is open', () => {
    render(
      <MemoryRouter>
        <SendCurriculumDialog
          targetClientId="client-002"
          course={{ id: 'c1', title: 'CBT' }}
          onClose={vi.fn()}
        />
      </MemoryRouter>,
    )
    expect(screen.getByRole('combobox')).toBeDisabled()
    expect(screen.getByRole('combobox')).toHaveTextContent('@bong-b')
  })
  it('filters by identity code', () => {
    render(
      <MemoryRouter>
        <SendCurriculumDialog course={{ id: 'c1', title: 'CBT' }} onClose={vi.fn()} />
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByRole('textbox', { name: /Tìm khách hàng/ }), {
      target: { value: '@bong-b' },
    })
    HTMLElement.prototype.scrollIntoView = vi.fn()
    fireEvent.click(screen.getByRole('combobox'))
    expect(screen.getAllByRole('option')).toHaveLength(1)
    expect(screen.getByRole('option', { name: /@bong-b/ })).toBeInTheDocument()
  })
})
