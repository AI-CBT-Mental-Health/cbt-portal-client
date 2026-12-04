import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SubmissionInbox } from './SubmissionInbox'

vi.mock('@/features/treatment/data/useSubmissions', () => ({
  useSubmissions: () => ({
    submissions: [
      {
        id: 'one',
        clientId: 'client',
        client: 'Khách',
        title: 'Bài buổi một',
        sessionNumber: 1,
        status: 'pending',
      },
      {
        id: 'two',
        clientId: 'client',
        client: 'Khách',
        title: 'Bài buổi hai',
        sessionNumber: 2,
        status: 'pending',
      },
    ],
  }),
  useGradeSubmission: () => ({ mutate: vi.fn() }),
}))
vi.mock('./VersionedSubmissionReview', () => ({
  VersionedSubmissionReview: () => <div>Chi tiết bài làm</div>,
}))

describe('SubmissionInbox lesson scope', () => {
  it('only shows assigned lesson exercises and hides the lesson selector', () => {
    render(<SubmissionInbox clientId="client" exerciseIds={['one']} />)
    expect(screen.getByText('Bài buổi một')).toBeVisible()
    expect(screen.queryByText('Bài buổi hai')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('shows no exercises when the current lesson has none', () => {
    render(<SubmissionInbox clientId="client" exerciseIds={[]} />)
    expect(screen.getByText('Không có bài cần chấm')).toBeVisible()
    expect(screen.queryByText('Bài buổi một')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('keeps the lesson selector in the general grading inbox', () => {
    render(<SubmissionInbox />)
    expect(screen.getByRole('combobox')).toBeVisible()
    expect(screen.getByRole('combobox', { name: 'Lọc theo buổi' })).toHaveTextContent('Tất cả buổi')
  })
})
