import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

import { ClientExercisesPage } from './ClientExercisesPage'

const homeworkState = { homework: [], isLoading: false }
const handoutState = { data: { handouts: [] } }

// Trang dùng hook gộp (`useMyHomework`) — mock ở đúng tầng data để test còn
// kiểm được việc chuẩn hoá status của 2 nguồn.
vi.mock('@/features/exercises/data/useMyHomework', () => ({
  useMyHomework: () => homeworkState,
}))
vi.mock('@/features/handouts/data/useHandouts', () => ({
  useHandouts: () => handoutState,
}))

const base = {
  dueDate: null,
  sessionNumber: null,
  submittedAt: null,
  gradeScore: null,
  gradeFeedback: null,
}

describe('ClientExercisesPage', () => {
  beforeEach(() => {
    homeworkState.isLoading = false
    homeworkState.homework = [
      {
        ...base,
        id: '1',
        source: 'exercise',
        title: 'Thought Record',
        status: 'in_progress',
        sessionNumber: 3,
        dueDate: '2999-01-02',
      },
      {
        ...base,
        id: '2',
        source: 'exercise',
        title: 'Activity Log',
        status: 'assigned',
        dueDate: '2000-01-02',
      },
      {
        ...base,
        id: '3',
        source: 'exercise',
        title: 'Cognitive Model',
        status: 'graded',
        submittedAt: '2026-09-25T10:00:00Z',
        gradeScore: 88,
        gradeFeedback: 'Hiểu đúng mô hình cơ bản.',
      },
      {
        ...base,
        id: '4',
        source: 'exercise',
        title: 'Bridging Sessions',
        status: 'submitted',
        submittedAt: '2026-09-30T10:00:00Z',
      },
    ]
    handoutState.data = {
      handouts: [
        {
          id: 'h1',
          title: 'Hít thở sâu',
          description: 'Bài thư giãn 5 phút',
          category: 'relaxation',
          duration: '5 phút',
        },
        {
          id: 'h2',
          title: 'Ghi suy nghĩ',
          description: 'Nhận diện suy nghĩ tự động',
          category: 'cognitive',
          duration: '10 phút',
        },
      ],
    }
  })

  it('explains the library and avoids nesting a scroll view when embedded', () => {
    render(
      <MemoryRouter initialEntries={['/?tab=library']}>
        <ClientExercisesPage embedded />
      </MemoryRouter>,
    )
    expect(screen.getByText(/Các mẫu worksheet để tham khảo/)).toBeInTheDocument()
    expect(screen.getByText('Hít thở sâu')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Thư viện worksheet' })).toBeNull()
  })

  it('mở ở tab "Của tôi" chỉ với bài cần làm, đếm đúng theo dữ liệu thật', () => {
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('tab', { name: /Của tôi/, selected: true })).toHaveTextContent('2')
    expect(screen.getByRole('tab', { name: /Thư viện/ })).toHaveTextContent('2')
    expect(screen.getByRole('tab', { name: /Đã nộp/ })).toHaveTextContent('2')

    const hero = screen.getByRole('region', { name: 'Thought Record' })
    expect(hero).toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Sau đó' })
    expect(within(list).getByText('Activity Log')).toBeInTheDocument()
    expect(within(list).queryByText('Thought Record')).not.toBeInTheDocument()
    expect(screen.queryByText('Cognitive Model')).not.toBeInTheDocument()
  })

  it('hero là bài đang làm trước, kèm tiến độ cả liệu trình', () => {
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    const hero = screen.getByRole('region', { name: 'Thought Record' })
    expect(within(hero).getByText(/Bài tiếp theo · Buổi 3/)).toBeInTheDocument()
    expect(
      within(hero).getByRole('img', { name: 'Đã hoàn thành 2 trên 4 bài' }),
    ).toBeInTheDocument()
  })

  it('hạn gần hiện số ngày còn lại như con số lớn', () => {
    const d = new Date()
    d.setDate(d.getDate() + 2)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    homeworkState.homework = [
      {
        ...base,
        id: 'x',
        source: 'exercise',
        title: 'Sắp đến hạn',
        status: 'assigned',
        dueDate: iso,
      },
    ]
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    const hero = screen.getByRole('region', { name: 'Sắp đến hạn' })
    expect(within(hero).getByText('ngày còn lại').previousSibling).toHaveTextContent('2')
  })

  it('bài quá hạn gần hiện số ngày quá hạn', () => {
    const d = new Date()
    d.setDate(d.getDate() - 3)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    homeworkState.homework = [
      { ...base, id: 'x', source: 'exercise', title: 'Trễ rồi', status: 'assigned', dueDate: iso },
    ]
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    const hero = screen.getByRole('region', { name: 'Trễ rồi' })
    expect(within(hero).getByText('ngày quá hạn').previousSibling).toHaveTextContent('3')
  })

  it('hết bài cần làm thì hero chúc mừng thay vì để trống', () => {
    homeworkState.homework = homeworkState.homework.filter(
      (e) => e.status !== 'assigned' && e.status !== 'in_progress',
    )
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('region', { name: 'Bạn đã làm xong mọi bài tập' })).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Sau đó' })).not.toBeInTheDocument()
  })

  it('đánh dấu quá hạn và hiện số buổi', () => {
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    expect(screen.getByText(/Buổi 3/)).toBeInTheDocument()
    expect(screen.getByText(/Quá hạn/)).toBeInTheDocument()
    expect(screen.getAllByText(/^Hạn /)).toHaveLength(1)
  })

  it('tab "Đã nộp" hiện điểm và nhận xét thật, không còn dữ liệu mẫu cứng', () => {
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('tab', { name: /Đã nộp/ }))
    expect(screen.getByText('88')).toBeInTheDocument()
    expect(screen.getByText('Hiểu đúng mô hình cơ bản.')).toBeInTheDocument()
    expect(screen.getByText('Bridging Sessions')).toBeInTheDocument()
    expect(screen.queryByText('Rating Moods Tuần 1')).not.toBeInTheDocument()
    expect(screen.queryByText('Thought Record')).not.toBeInTheDocument()
  })

  it('bài nộp xếp mới nhất lên trước', () => {
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('tab', { name: /Đã nộp/ }))
    const titles = within(screen.getByRole('list'))
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent)
    expect(titles).toEqual(['Bridging Sessions', 'Cognitive Model'])
  })

  it('tab rỗng có thông điệp riêng', () => {
    homeworkState.homework = []
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    expect(screen.getByText('Bạn chưa có bài tập nào cần làm.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: /Đã nộp/ }))
    expect(screen.getByText('Chưa có bài nào được nộp.')).toBeInTheDocument()
  })

  it('thư viện nằm trong khung cuộn phân trang, không trải dài card ra trang', () => {
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('tab', { name: /Thư viện/ }))

    // Vùng cuộn của ScrollView — `role="region"` + aria-label.
    const scroll = screen.getByRole('region', { name: 'Thư viện worksheet' })
    expect(scroll).toHaveAttribute('data-testid', 'scroll-view')

    // Card nằm TRONG 1 trang của ScrollView, không phải `<ul>` trải dài ở gốc.
    const pages = scroll.querySelectorAll('[data-scrollview-page]')
    expect(pages.length).toBeGreaterThan(0)
    expect(within(pages[0]).getByText('Hít thở sâu')).toBeInTheDocument()

    // Grid card render trong ScrollView (không phải ul trực tiếp của tab).
    expect(scroll.querySelector('ul.grid')).toBeInTheDocument()
  })

  it('thư viện tìm theo từ khoá và hiện nhãn danh mục tiếng Việt', () => {
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('tab', { name: /Thư viện/ }))
    expect(screen.getByText('Thư giãn')).toBeInTheDocument()
    expect(screen.getByText('Nhận thức')).toBeInTheDocument()

    fireEvent.change(screen.getByRole('searchbox', { name: 'Tìm worksheet' }), {
      target: { value: 'hít thở' },
    })
    expect(screen.getByText('Hít thở sâu')).toBeInTheDocument()
    expect(screen.queryByText('Ghi suy nghĩ')).not.toBeInTheDocument()

    fireEvent.change(screen.getByRole('searchbox', { name: 'Tìm worksheet' }), {
      target: { value: 'zzz' },
    })
    expect(screen.getByText('Không tìm thấy worksheet phù hợp.')).toBeInTheDocument()
  })

  it('segmented control điều hướng bằng phím mũi tên và liên kết tab với panel', () => {
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    const mine = screen.getByRole('tab', { name: /Của tôi/ })
    mine.focus()
    fireEvent.keyDown(mine, { key: 'ArrowRight' })

    const library = screen.getByRole('tab', { name: /Thư viện/, selected: true })
    expect(library).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', library.id)
    expect(library).toHaveAttribute('aria-controls', screen.getByRole('tabpanel').id)

    fireEvent.keyDown(library, { key: 'End' })
    expect(screen.getByRole('tab', { name: /Ôn tập nhanh/, selected: true })).toHaveFocus()
    expect(screen.getByRole('heading', { name: 'Chọn chế độ ôn tập' })).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('tab', { name: /Ôn tập nhanh/ }), { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: /Của tôi/, selected: true })).toHaveFocus()
  })

  it('không còn <style> nhúng hay nút "Mở bài tập" không làm gì', () => {
    const { container } = render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    expect(container.querySelector('style')).toBeNull()
    expect(
      screen.queryByRole('button', { name: /Mở bài tập|Mở worksheet/ }),
    ).not.toBeInTheDocument()
  })

  /* ───── gộp bài tập + quiz vào cùng 1 danh sách ───── */

  it('bài quiz đã giao xuất hiện trong tab "Của tôi" cùng bài tập', () => {
    homeworkState.homework = [
      { ...base, id: 'e1', source: 'exercise', title: 'Thought Record', status: 'assigned' },
      { ...base, id: 'q1', source: 'quiz', title: 'Trắc nghiệm tuần 3', status: 'assigned' },
    ]
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    expect(screen.getByText('Trắc nghiệm tuần 3')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Của tôi/, selected: true })).toHaveTextContent('2')
  })

  it('badge phân biệt nguồn: Bài tập vs Bài kiểm tra', () => {
    homeworkState.homework = [
      { ...base, id: 'e1', source: 'exercise', title: 'Thought Record', status: 'assigned' },
      { ...base, id: 'q1', source: 'quiz', title: 'Trắc nghiệm tuần 3', status: 'assigned' },
    ]
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    expect(screen.getByText('Bài tập')).toBeInTheDocument()
    expect(screen.getByText('Bài kiểm tra')).toBeInTheDocument()
  })

  it('tab "Đã nộp" hiện điểm của quiz (chấm theo %) lẫn bài tập', () => {
    homeworkState.homework = [
      {
        ...base,
        id: 'q1',
        source: 'quiz',
        title: 'Trắc nghiệm tuần 3',
        status: 'graded',
        score: 92,
        submittedAt: '2026-09-28T10:00:00Z',
      },
      {
        ...base,
        id: 'e1',
        source: 'exercise',
        title: 'Cognitive Model',
        status: 'graded',
        gradeScore: 88,
        gradeFeedback: 'Hiểu đúng mô hình cơ bản.',
        submittedAt: '2026-09-25T10:00:00Z',
      },
    ]
    render(
      <MemoryRouter>
        <ClientExercisesPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('tab', { name: /Đã nộp/ }))
    expect(screen.getByText('92')).toBeInTheDocument()
    expect(screen.getByText('88')).toBeInTheDocument()
    expect(screen.getByText('Hiểu đúng mô hình cơ bản.')).toBeInTheDocument()
  })
})
