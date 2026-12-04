/**
 * @file Tests for CBT reference preset selectors trong CourseEditorModal.
 *
 * ## Vì sao cần test này
 *
 * Bác sĩ soạn chương trình phải bám được nguồn sách (VA MIRECC). Modal cần
 * preset cho:
 *  - **chương trình** (program) — chọn outline Appendix B,
 *  - **buổi** (session) — chọn 1 trong 8 buổi của outline,
 *  - **module** — chọn module sách để điền tiêu đề/mục tiêu,
 *  - **tiêu đề / mục tiêu / agenda** — điền nhanh từ nguồn.
 *
 * Ràng buộc quan trọng: **luôn phải còn đường nhập tùy chỉnh** — chọn preset
 * không được xoá khả năng sửa tự do.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CourseEditorModal } from './course-editor-modal'

import { apiFetch } from '@/core/http/httpClient'

vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))

const catalog = {
  version: '1.0.0',
  sources: [
    {
      id: 'provider-guide',
      title: "A Provider's Guide to Brief Cognitive Behavioral Therapy",
      version: '2021',
      printedPageCount: 164,
      pdfPageCount: 164,
    },
  ],
  modules: [
    {
      id: 'provider-m16',
      sourceId: 'provider-guide',
      number: 16,
      title: 'Relaxation',
      printedPage: 119,
      pdfPage: 119,
      objectives: ['Dạy thư giãn cơ tiến trình'],
      agenda: ['Thư giãn cơ tiến trình'],
      worksheetIds: [],
    },
  ],
  programs: [
    {
      id: 'brief-cbt-anxiety',
      title: 'Brief CBT — Lo âu',
      sourceId: 'provider-guide',
      sourceRef: 'Provider Guide Appendix B — Sample Outline #2',
      sessionCount: 8,
      sessionDurationMin: null,
      modules: ['provider-m16'],
      sessions: [
        {
          number: 1,
          title: 'Buổi 1 — Thiết lập quan hệ và đặt mục tiêu',
          objectives: ['Thiết lập quan hệ trị liệu'],
          agenda: ['Giới thiệu CBT'],
          moduleId: 'provider-m16',
        },
        {
          number: 2,
          title: 'Buổi 2 — Thư giãn cơ tiến trình',
          objectives: ['Giới thiệu và thực hành thư giãn cơ tiến trình'],
          agenda: ['Thực hành thư giãn'],
          moduleId: 'provider-m16',
        },
      ],
    },
  ],
  worksheets: [],
}

const newCourse = {
  id: '__new__',
  title: 'Chương trình thử nghiệm',
  summary: '',
  sessionCount: 8,
  sessionDurationMin: 50,
  sessions: Array.from({ length: 8 }, (_, i) => ({
    number: i + 1,
    title: '',
    durationMin: 50,
    objectives: [],
    agenda: [],
    lessonPlan: '',
    materials: [],
  })),
}

beforeEach(() => {
  vi.clearAllMocks()
  apiFetch.mockResolvedValue(catalog)
})

function show(course = newCourse) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <CourseEditorModal open onClose={() => {}} course={course} onSave={() => {}} />
    </QueryClientProvider>,
  )
}

/** Chọn 1 option trong `<select>` theo label của option. */
function selectOption(labelText, optionText) {
  const select = screen.getByLabelText(labelText)
  fireEvent.change(select, { target: { value: optionText } })
}

describe('CourseEditorModal — preset nguồn CBT', () => {
  it('hiện preset chương trình lấy từ catalog nguồn', async () => {
    show()
    const programSelect = await screen.findByLabelText('Chương trình nguồn (VA MIRECC)')
    const options = within(programSelect).getAllByRole('option').map((o) => o.textContent)
    expect(options).toContain('Brief CBT — Lo âu')
  })

  it('chọn chương trình → hiện preset buổi theo outline đó', async () => {
    show()
    const programSelect = await screen.findByLabelText('Chương trình nguồn (VA MIRECC)')
    fireEvent.change(programSelect, { target: { value: 'brief-cbt-anxiety' } })

    const sessionSelect = await screen.findByLabelText('Buổi theo nguồn')
    const options = within(sessionSelect).getAllByRole('option').map((o) => o.textContent)
    expect(options.some((text) => text.includes('Thư giãn cơ tiến trình'))).toBe(true)
  })

  it('chọn buổi nguồn → điền tiêu đề + mục tiêu + agenda vào buổi đang sửa', async () => {
    const onSave = vi.fn()
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <CourseEditorModal open onClose={() => {}} course={newCourse} onSave={onSave} />
      </QueryClientProvider>,
    )

    const programSelect = await screen.findByLabelText('Chương trình nguồn (VA MIRECC)')
    fireEvent.change(programSelect, { target: { value: 'brief-cbt-anxiety' } })

    const sessionSelect = await screen.findByLabelText('Buổi theo nguồn')
    fireEvent.change(sessionSelect, { target: { value: '2' } })

    // Chọn buổi nguồn đã điền sẵn tiêu đề + mục tiêu + agenda cho buổi tương ứng.
    const titleInput = screen.getByLabelText('Tiêu đề Buổi 2')
    expect(titleInput).toHaveValue('Buổi 2 — Thư giãn cơ tiến trình')

    // Đặt tên các buổi còn lại để qua validation "còn buổi chưa đặt tên".
    for (const number of [1, 3, 4, 5, 6, 7, 8]) {
      fireEvent.change(screen.getByLabelText(`Tiêu đề Buổi ${number}`), {
        target: { value: `Buổi ${number}` },
      })
    }

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => expect(onSave).toHaveBeenCalled())
    const saved = onSave.mock.calls[0][0]
    const session2 = saved.sessions.find((s) => s.number === 2)
    expect(session2.title).toBe('Buổi 2 — Thư giãn cơ tiến trình')
    expect(session2.objectives).toContain('Giới thiệu và thực hành thư giãn cơ tiến trình')
    expect(session2.agenda.map((a) => a.item)).toContain('Thực hành thư giãn')
  })

  it('áp dụng toàn bộ đề cương nguồn và vẫn giữ thời lượng do therapist chọn', async () => {
    show()
    fireEvent.change(await screen.findByLabelText('Chương trình nguồn (VA MIRECC)'), {
      target: { value: 'brief-cbt-anxiety' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng toàn bộ 8 buổi theo mẫu' }))
    expect(screen.getByLabelText('Tên chương trình điều trị')).toHaveValue('Brief CBT — Lo âu')
    expect(screen.getByLabelText('Tiêu đề Buổi 1')).toHaveValue(catalog.programs[0].sessions[0].title)
    expect(screen.getByLabelText('Tiêu đề Buổi 2')).toHaveValue(catalog.programs[0].sessions[1].title)
    expect(screen.queryByLabelText('Tiêu đề Buổi 3')).not.toBeInTheDocument()
  })

  it('không thay toàn bộ nội dung khi chương trình có buổi được bảo vệ', async () => {
    show({ ...newCourse, protectedSessionNumbers: [1] })
    fireEvent.change(await screen.findByLabelText('Chương trình nguồn (VA MIRECC)'), {
      target: { value: 'brief-cbt-anxiety' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng toàn bộ 8 buổi theo mẫu' }))
    expect(screen.getByLabelText('Tên chương trình điều trị')).toHaveValue(newCourse.title)
    expect(screen.getByLabelText('Tiêu đề Buổi 1')).toHaveValue('')
    expect(screen.getByText(/Chương trình có buổi đã diễn ra/)).toBeInTheDocument()
  })

  it('preset module hiện nhãn kèm trang in', async () => {
    show()
    const programSelect = await screen.findByLabelText('Chương trình nguồn (VA MIRECC)')
    fireEvent.change(programSelect, { target: { value: 'brief-cbt-anxiety' } })
    const moduleSelect = await screen.findByLabelText('Module sách')
    const options = within(moduleSelect).getAllByRole('option').map((o) => o.textContent)
    expect(options.some((text) => text.includes('Relaxation') && text.includes('119'))).toBe(true)
  })

  it('vẫn cho nhập tùy chỉnh — preset không khoá ô nhập', async () => {
    show()
    const programSelect = await screen.findByLabelText('Chương trình nguồn (VA MIRECC)')
    fireEvent.change(programSelect, { target: { value: 'brief-cbt-anxiety' } })
    const sessionSelect = await screen.findByLabelText('Buổi theo nguồn')
    const options = within(sessionSelect).getAllByRole('option').map((o) => o.textContent)
    expect(options).toContain('Khác — nhập tùy chỉnh')
  })

  it('không hiện preset khi BE lỗi — modal vẫn dùng được', async () => {
    apiFetch.mockRejectedValue(new Error('boom'))
    show()
    await waitFor(() => expect(apiFetch).toHaveBeenCalled())
    expect(screen.queryByLabelText('Chương trình nguồn (VA MIRECC)')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Tên chương trình điều trị')).toBeInTheDocument()
  })
})
