import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { TherapistCoursesPage } from './TherapistCoursesPage'

vi.mock('@/features/curricula/data/useMyCurricula', () => ({
  fromCurriculumApi: (value) => value,
  useGlobalCurricula: () => ({ data: { curricula: [] } }),
  useMyCurricula: () => ({ data: { curricula: [{ id: 'p1', title: 'CBT' }] } }),
  useCreateCurriculum: () => ({}),
  useUpdateCurriculum: () => ({}),
  useDeleteCurriculum: () => ({}),
  useCloneCurriculum: () => ({}),
}))
vi.mock('@/features/clients/data/useMyClients', () => ({
  useMyClients: () => ({ clients: [{ id: 'c1' }, { id: 'c2' }] }),
}))
vi.mock('@/features/chat/ui/SendCurriculumDialog', () => ({ SendCurriculumDialog: () => null }))
vi.mock('@/components/curriculum/course-editor-modal', () => ({ CourseEditorModal: () => null }))
vi.mock('@/core/http/httpClient', () => ({
  apiFetch: vi.fn().mockResolvedValue({
    curriculum: { id: 'p1', title: 'CBT' },
    enrollments: [
      { id: 'e1', clientId: 'c1', clientName: 'Bông', status: 'active', progress: 25 },
      { id: 'e2', clientId: 'c2', clientName: 'Đã kết thúc', status: 'completed' },
      { id: 'e3', clientId: 'other', clientName: 'Không phụ trách', status: 'active' },
    ],
  }),
}))
describe('Therapist program participants', () => {
  it('links programs to their participants and shows active assigned clients', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/therapist/courses/p1?tab=personal']}>
          <Routes>
            <Route path="/therapist/courses/:id" element={<TherapistCoursesPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(await screen.findByRole('link', { name: 'Bông' })).toHaveAttribute(
      'href',
      '/therapist/clients/c1/courses/p1',
    )
    expect(screen.getByRole('link', { name: 'CBT' })).toHaveAttribute(
      'href',
      '/therapist/courses/p1?tab=personal#participants',
    )
    expect(screen.getByText('Tiến độ 25%')).toBeInTheDocument()
    expect(screen.getByText('Thân chủ đang tham gia')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'Tìm chương trình' }), {
      target: { value: 'không có' },
    })
    expect(screen.queryByRole('link', { name: 'CBT' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Xoá bộ lọc' }))
    expect(screen.getByRole('link', { name: 'CBT' })).toBeInTheDocument()
    expect(screen.queryByText('Đã kết thúc')).toBeNull()
    expect(screen.queryByText('Không phụ trách')).toBeNull()
  })
})
