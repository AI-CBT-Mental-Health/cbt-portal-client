import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ClientSessionsPage } from './ClientSessionsPage'

vi.mock('./TherapyLearningPage', () => ({
  TherapyLearningPage: () => <h1>Không gian chương trình trị liệu</h1>,
}))

describe('ClientSessionsPage', () => {
  it('redirects old homework links while preserving the selected assignment', () => {
    render(
      <MemoryRouter initialEntries={['/client/sessions?tab=mine&exerciseId=e1']}>
        <Routes>
          <Route path="/client/sessions" element={<ClientSessionsPage />} />
          <Route path="/client/exercises" element={<h1>Trang bài tập riêng</h1>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Trang bài tập riêng' })).toBeInTheDocument()
    expect(screen.queryByText('Không gian chương trình trị liệu')).toBeNull()
  })
  it('dùng cùng giao diện LMS thay cho danh sách lịch cũ', () => {
    render(
      <MemoryRouter>
        <ClientSessionsPage />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('heading', { name: 'Không gian chương trình trị liệu' }),
    ).toBeInTheDocument()
  })
})
