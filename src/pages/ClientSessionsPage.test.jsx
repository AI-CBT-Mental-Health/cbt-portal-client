import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ClientSessionsPage } from './ClientSessionsPage'

vi.mock('./TherapyLearningPage', () => ({
  TherapyLearningPage: () => <h1>Không gian chương trình trị liệu</h1>,
}))

describe('ClientSessionsPage', () => {
  it('dùng cùng giao diện LMS thay cho danh sách lịch cũ', () => {
    render(<ClientSessionsPage />)
    expect(
      screen.getByRole('heading', { name: 'Không gian chương trình trị liệu' }),
    ).toBeInTheDocument()
  })
})
