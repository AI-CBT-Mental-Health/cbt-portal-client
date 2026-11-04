import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { CounselorDetailPage } from './CounselorDetailPage'

const COUNSELOR = {
  id: 'seed-t-006',
  fullName: 'ThS. Đặng Văn Tú',
  title: 'Thạc sĩ Giáo dục đặc biệt',
  bio: 'Chuyên hỗ trợ vị thành niên và gia đình.',
  specialty: ['Tuổi teen', 'Hỗ trợ gia đình'],
  approach: 'CBT + ACT',
  languages: 'Tiếng Việt',
  experience: 8,
  rating: 4.8,
  totalSessions: 120,
  pricePerSession: 800000,
  nextAvailable: 'Thứ Hai, 10/11',
  crisisCompetent: true,
  maxSeverity: 'Trung bình',
  location: 'Hà Nội',
  treatmentModalities: ['CBT'],
  populationSuitability: ['adolescents', 'adults'],
  education: [{ degree: 'Thạc sĩ Giáo dục đặc biệt', institution: 'ĐH Sư phạm', year: 2018 }],
  certifications: ['Chứng chỉ CBT'],
  sessionFormats: ['Trực tuyến'],
}

let currentUser = { id: 'c-001', fullName: 'Nguyễn An', role: 'client' }

vi.mock('@/features/counselors/data/useCounselors', () => ({
  useCounselor: () => ({ data: COUNSELOR, isLoading: false, error: null }),
}))

vi.mock('@/stores/authStore', () => ({
  getCurrentUser: () => currentUser,
}))

// Drawer thật dùng Radix portal; test này chỉ kiểm tra page, nên thay bằng stub.
vi.mock('@/features/connection-requests/ui/RequestConnectionModal', () => ({
  RequestConnectionModal: () => null,
}))

function renderPage(props = {}) {
  return render(
    <MemoryRouter initialEntries={['/client/counselors/seed-t-006']}>
      <Routes>
        <Route
          path="/client/counselors/:id"
          element={<CounselorDetailPage context="client" {...props} />}
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('CounselorDetailPage — đồng bộ UI/UX Apple với các trang client', () => {
  it('dùng nhóm nội dung .cbt-surface thay vì đường kẻ editorial', () => {
    const { container } = renderPage()

    expect(container.querySelectorAll('.cbt-surface').length).toBeGreaterThanOrEqual(3)
    expect(screen.getByRole('heading', { level: 1, name: /Đặng Văn Tú/ })).toBeInTheDocument()
  })

  it('hiển thị tên, chuyên môn và phí dạng số lớn', () => {
    renderPage()

    expect(screen.getByText('Tuổi teen')).toBeInTheDocument()
    expect(screen.getByText('800.000 ₫')).toBeInTheDocument()
    expect(screen.getByText(/8 năm kinh nghiệm/)).toBeInTheDocument()
  })

  it('dịch nhãn đối tượng phù hợp sang tiếng Việt', () => {
    renderPage()

    expect(screen.getByText('Thanh thiếu niên')).toBeInTheDocument()
    expect(screen.getByText('Người trưởng thành')).toBeInTheDocument()
    expect(screen.queryByText('adolescents')).toBeNull()
  })

  it('không in slug máy đọc hay chuỗi ISO thô ra giao diện', () => {
    renderPage()

    // `sessionFormats` và `maxSeverity` là giá trị dùng chung với bộ matching.
    expect(screen.getByText('Trực tuyến')).toBeInTheDocument()
    expect(screen.getByText('Trung bình')).toBeInTheDocument()
    expect(screen.queryByText(/^video, chat$/i)).toBeNull()
    expect(screen.queryByText(/^\d{4}-\d{2}-\d{2}T/)).toBeNull()
  })

  it('CTA kết nối cho bệnh nhân, kèm ghi chú giám sát viên duyệt', () => {
    renderPage()

    expect(screen.getByRole('button', { name: /Yêu cầu kết nối/ })).toBeInTheDocument()
    expect(screen.getByText(/giám sát viên xem xét/)).toBeInTheDocument()
  })

  it('khách chưa đăng nhập thấy CTA đăng nhập', () => {
    currentUser = null
    renderPage()

    expect(screen.getByRole('link', { name: /Đăng nhập để kết nối/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Yêu cầu kết nối/ })).toBeNull()
  })
})
