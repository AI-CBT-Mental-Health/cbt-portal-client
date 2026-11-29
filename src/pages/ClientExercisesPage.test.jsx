import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ClientExercisesPage } from './ClientExercisesPage'

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (select) => select({ user: { id: 'client-1' } }),
}))
vi.mock('@/features/curricula/data/useLearning', () => ({
  useLearning: () => ({ data: { assignments: [{ id: 'a1' }] } }),
}))
vi.mock('@/features/curricula/ui/AssignmentCalendar', () => ({
  AssignmentCalendar: ({ assignments }) => (
    <section aria-label="Lịch bài tập">{assignments.length} bài tập</section>
  ),
}))

describe('ClientExercisesPage', () => {
  it('shows the homework calendar on a dedicated page', () => {
    render(<ClientExercisesPage />)
    expect(screen.getByRole('heading', { name: 'Bài tập của tôi' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Lịch bài tập' })).toHaveTextContent('1 bài tập')
    expect(screen.queryByText('Chương trình điều trị')).toBeNull()
  })
})
