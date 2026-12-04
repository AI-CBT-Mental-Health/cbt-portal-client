// Probe: does the useEffect clobber user typing when `exercise` identity changes?
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { AssignedExerciseActions } from '@/features/curricula/ui/AssignedExerciseActions'

const request = vi.hoisted(() => vi.fn())
vi.mock('@/core/http/httpClient', () => ({ apiFetch: request }))
vi.mock('@/app/providers/toastStore', () => ({
  useToastStore: (selector) => (selector ? selector({ push: vi.fn() }) : { push: vi.fn() }),
}))
vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, useQueryClient: () => ({ invalidateQueries: vi.fn() }) }
})

const BASE = {
  id: 'ex-1',
  title: 'Thought Record',
  description: 'Điền hằng ngày',
  dueDate: '2026-12-10',
  status: 'assigned',
}

describe('probe', () => {
  it('clobbers typing when parent re-renders with a new exercise identity', async () => {
    const client = new QueryClient()
    const { rerender } = render(
      <QueryClientProvider client={client}>
        <AssignedExerciseActions exercise={BASE} />
      </QueryClientProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Sửa bài tập' }))
    await screen.findByRole('dialog')

    fireEvent.change(screen.getByLabelText('Tiêu đề bài tập'), {
      target: { value: 'BẢN SỬA CỦA TÔI' },
    })
    expect(screen.getByLabelText('Tiêu đề bài tập')).toHaveValue('BẢN SỬA CỦA TÔI')

    // Parent re-render with a NEW object identity (same data) — what happens?
    rerender(
      <QueryClientProvider client={client}>
        <AssignedExerciseActions exercise={{ ...BASE }} />
      </QueryClientProvider>,
    )

    await waitFor(() => {
      console.log('VALUE AFTER RERENDER =', screen.getByLabelText('Tiêu đề bài tập').value)
    })
    console.log('FINAL VALUE =', screen.getByLabelText('Tiêu đề bài tập').value)
  })
})
