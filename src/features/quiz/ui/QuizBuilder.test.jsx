import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { QuizBuilder } from './QuizBuilder'

import { useToastStore } from '@/app/providers/toastStore'

const ai = vi.hoisted(() => ({ mutate: vi.fn() }))
vi.mock('@/features/ai/data/useAi', () => ({
  useAiQuizGen: () => ({ mutate: ai.mutate, isPending: false }),
}))

beforeEach(() => {
  vi.clearAllMocks()
  useToastStore.setState({ toasts: [] })
})

describe('QuizBuilder AI drafts', () => {
  it('renders generated questions and announces success without a runtime error', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <QuizBuilder courseContext={{ title: 'CBT cơ bản' }} />
      </QueryClientProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'AI tạo', exact: true }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate →', exact: true }))
    expect(ai.mutate).toHaveBeenCalledOnce()
    const callbacks = ai.mutate.mock.calls[0][1]
    expect(() =>
      act(() =>
        callbacks.onSuccess({
          questions: [
            {
              type: 'mcq',
              content: 'Đâu là một suy nghĩ tự động?',
              options: [
                { id: 'a', text: 'Tôi sẽ thất bại' },
                { id: 'b', text: 'Trời mưa' },
              ],
              correctAnswer: 'a',
              explanation: 'Suy nghĩ xuất hiện tự động trong tình huống.',
            },
          ],
        }),
      ),
    ).not.toThrow()
    expect(screen.getByText('Đâu là một suy nghĩ tự động?')).toBeInTheDocument()
    expect(useToastStore.getState().toasts.at(-1)).toMatchObject({
      type: 'success',
      message: expect.stringContaining('1 câu hỏi'),
    })
  })
})
