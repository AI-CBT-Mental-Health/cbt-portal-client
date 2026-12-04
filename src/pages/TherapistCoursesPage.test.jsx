import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { TherapistCoursesPage } from './TherapistCoursesPage'

vi.mock('@/features/curricula/data/useMyCurricula', () => ({
  fromCurriculumApi: (value) => value,
  useGlobalCurricula: () => ({ data: { curricula: [] } }),
  useMyCurricula: () => ({
    data: {
      curricula: Array.from({ length: 7 }, (_, index) => ({
        id: `p${index + 1}`,
        title: index === 0 ? 'CBT' : `CBT ${index + 1}`,
      })),
    },
  }),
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
describe('Therapist program library', () => {
  it('keeps cards in one continuous list inside a content-sized scroll region', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/therapist/courses?tab=personal']}>
          <TherapistCoursesPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    const region = screen.getByRole('region', { name: 'Danh sách chương trình' })
    expect(region.style.maxHeight).toBe('min(70vh, 640px)')
    expect(region.style.height).toBe('')
    expect(within(region).getAllByRole('list')).toHaveLength(1)
    expect(within(region).getAllByRole('listitem')).toHaveLength(7)
    expect(within(region).getByRole('link', { name: 'CBT' })).toHaveAttribute(
      'href',
      '/therapist/courses/p1',
    )
  })
})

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
    expect(screen.getByRole('heading', { name: 'CBT', level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Kho chương trình điều trị/ })).toHaveAttribute(
      'href',
      '/therapist/courses',
    )
    expect(screen.queryByRole('textbox', { name: 'Tìm chương trình' })).toBeNull()
    expect(screen.getByText('Tiến độ 25%')).toBeInTheDocument()
    expect(screen.getByText('Thân chủ đang tham gia')).toBeInTheDocument()
    expect(screen.queryByText('Đã kết thúc')).toBeNull()
    expect(screen.queryByText('Không phụ trách')).toBeNull()
  })
})
