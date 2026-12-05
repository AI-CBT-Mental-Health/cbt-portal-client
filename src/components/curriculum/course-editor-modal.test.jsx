/**
 * @file Tests cho CourseEditorModal — chọn module theo từng buổi + lưu.
 *
 * ## Phạm vi
 *
 * Editor chỉ còn 1 đường chọn module: **trong từng buổi** (per-session).
 * Bộ chọn "chương trình nguồn / buổi theo nguồn" (CbtReferencePanel) đã bị
 * gỡ khỏi modal — giữ lại sẽ gây nhầm lẫn vì nội dung nguồn ghi đè cả
 * chương trình. Test bảo đảm:
 *
 *  1. Modal **không** còn render bộ chọn nguồn nào.
 *  2. Chọn nhiều module ở nhiều buổi → `onSave` nhận đủ `moduleIds`.
 *  3. Cùng một module ID được dùng lại ở nhiều buổi.
 *  4. Buổi được bảo vệ (đã diễn ra / có lịch hẹn) giữ nguyên dữ liệu gốc.
 *  5. Mỗi buổi **sửa được** phải có ít nhất 1 module thì mới lưu được.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CourseEditorModal } from './course-editor-modal'

import { toCurriculumApiBody } from '@/features/curricula/data/useMyCurricula'

vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))

/** Catalog đủ dùng cho module selector (đọc từ file thật, không mock). */
const PROVIDER_MODULE_IDS = ['provider-m04', 'provider-m05', 'provider-m06']

/**
 * Fixture mặc định: mỗi buổi đã có ít nhất 1 module.
 *
 * Từ bắt buộc mới (mỗi buổi phải có module) khiến fixture "rỗng" không thể
 * dùng cho các test hợp lệ — nên fixture chuẩn luôn có module sẵn.
 */
function makeCourse(overrides = {}) {
  return {
    id: '__new__',
    title: 'Chương trình thử nghiệm',
    summary: '',
    sessionCount: 3,
    sessionDurationMin: 50,
    sessions: Array.from({ length: 3 }, (_, i) => ({
      number: i + 1,
      title: `Buổi ${i + 1}`,
      durationMin: 50,
      moduleIds: ['provider-m04'],
      objectives: [],
      agenda: [],
      lessonPlan: '',
      materials: [],
    })),
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

/** Render modal với `onSave` spy, trả về spy để assert payload. */
function show(course = makeCourse(), onSave = vi.fn()) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <CourseEditorModal open onClose={() => {}} course={course} onSave={onSave} />
    </QueryClientProvider>,
  )
  return onSave
}

/** Đặt tiêu đề cho mọi buổi để qua validation "còn buổi chưa đặt tên". */
function titleAllSessions(count = 3) {
  for (let number = 1; number <= count; number += 1) {
    fireEvent.change(screen.getByLabelText(`Tiêu đề Buổi ${number}`), {
      target: { value: `Buổi ${number}` },
    })
  }
}

/**
 * Chọn / bỏ chọn module cho một buổi.
 *
 * Bộ chọn module là popover + checkbox (mỗi buổi 1 nút "Chọn module CBT").
 * Module được định danh bằng `provider-mNN` → tương ứng module số NN.
 *
 * Checkbox là Radix → render `<button role="checkbox" aria-checked>` nên trạng
 * thái đọc bằng `aria-checked`, không phải `.checked`.
 *
 * Bỏ chọn dùng nút "Bỏ Module N" (nằm ngoài popover) → không phải quét 18
 * checkbox trong popover, giúp test nhanh và ổn định dưới tải song song.
 *
 * @param {number} sessionNumber - 1-based
 * @param {string[]} moduleIds - ví dụ `['provider-m04', 'provider-m05']`
 */
function selectModules(sessionNumber, moduleIds) {
  const wanted = moduleIds.map((id) => Number(id.replace('provider-m', '')))
  const card = sessionCard(sessionNumber)
  const expand = within(card).queryByRole('button', { name: 'Mở rộng' })
  if (expand) fireEvent.click(expand)

  // 1. Bỏ chọn module không còn nằm trong danh sách mới.
  for (const removeButton of within(card).queryAllByRole('button', { name: /^Bỏ Module \d+$/ })) {
    const match = /^Bỏ Module (\d+)$/.exec(removeButton.getAttribute('aria-label') || '')
    if (!match) continue
    if (!wanted.includes(Number(match[1]))) fireEvent.click(removeButton)
  }

  // 2. Chọn module còn thiếu.
  const missing = wanted.filter(
    (moduleNumber) => !within(card).queryByRole('button', { name: `Bỏ Module ${moduleNumber}` }),
  )
  if (missing.length) {
    fireEvent.click(within(card).getByRole('button', { name: /Chọn nội dung can thiệp CBT/ }))
    for (const moduleNumber of missing) {
      const checkbox = screen.getByRole('checkbox', {
        name: new RegExp(`^Module ${moduleNumber}:`),
      })
      if (checkbox.getAttribute('aria-checked') !== 'true') fireEvent.click(checkbox)
    }
    fireEvent.click(screen.getByRole('button', { name: 'Xong' }))
  }
}

/** Fieldset của 1 buổi — chứa tiêu đề + bộ chọn module của buổi đó. */
function sessionCard(sessionNumber) {
  return screen.getByLabelText(`Tiêu đề Buổi ${sessionNumber}`).closest('fieldset')
}

describe('CourseEditorModal — bỏ bộ chọn nguồn, giữ chọn module theo buổi', () => {
  it('cho phép thêm buổi mới khi buổi cũ chưa có module và được giữ nguyên', async () => {
    const legacy = makeCourse({
      id: 'legacy',
      sessions: makeCourse().sessions.map((s) => ({ ...s, moduleIds: [] })),
    })
    const save = show(legacy)
    fireEvent.click(screen.getByRole('button', { name: 'Thêm buổi' }))
    fireEvent.change(screen.getByLabelText('Tiêu đề Buổi 4'), { target: { value: 'Buổi bổ sung' } })
    selectModules(4, ['provider-m04'])
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))
    await waitFor(() => expect(save).toHaveBeenCalled())
    expect(save.mock.calls[0][0].sessions[0]).toEqual(legacy.sessions[0])
    expect(save.mock.calls[0][0].sessions[3].moduleIds).toEqual(['provider-m04'])
  })
  it('không render bộ chọn nguồn CBT (chương trình/buổi theo nguồn)', () => {
    show()
    expect(screen.queryByLabelText('Chương trình nguồn (VA MIRECC)')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Buổi theo nguồn')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Module sách')).not.toBeInTheDocument()
    expect(screen.queryByText(/Nội dung lấy sẵn từ nguồn CBT/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Áp dụng toàn bộ/ })).not.toBeInTheDocument()
  })

  it('chỉ hiện module của buổi đang mở rộng', () => {
    show()
    const card = sessionCard(2)
    expect(within(card).queryByText('Module CBT trong buổi này')).not.toBeInTheDocument()
    fireEvent.click(within(card).getByRole('button', { name: 'Mở rộng' }))
    expect(within(card).getByText('Module CBT trong buổi này')).toBeInTheDocument()
    fireEvent.click(within(card).getByRole('button', { name: 'Thu gọn' }))
    expect(within(card).queryByText('Module CBT trong buổi này')).not.toBeInTheDocument()
  })

  it('đánh dấu trường tên chương trình và tiêu đề buổi là bắt buộc', () => {
    show()
    expect(screen.getByLabelText(/Tên chương trình điều trị/)).toBeRequired()
    expect(screen.getByLabelText('Tiêu đề Buổi 1')).toBeRequired()
  })

  it(
    'lưu nhiều module cho nhiều buổi, dùng lại cùng một module ID',
    { timeout: 20000 },
    async () => {
      // Buổi 2 + 3 có module sẵn từ fixture; chỉ buổi 1 cần mở popover.
      const course = makeCourse({
        sessions: makeCourse().sessions.map((s, i) => ({
          ...s,
          moduleIds: i === 1 ? ['provider-m04', 'provider-m06'] : i === 2 ? ['provider-m05'] : [],
        })),
      })
      const onSave = show(course)
      titleAllSessions(3)

      selectModules(1, ['provider-m04', 'provider-m05'])

      fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

      await waitFor(() => expect(onSave).toHaveBeenCalled())
      const saved = onSave.mock.calls[0][0]
      const byNumber = (n) => saved.sessions.find((s) => s.number === n)

      expect(byNumber(1).moduleIds).toEqual(['provider-m04', 'provider-m05'])
      expect(byNumber(2).moduleIds).toEqual(['provider-m04', 'provider-m06'])
      expect(byNumber(3).moduleIds).toEqual(['provider-m05'])
      // Cùng ID dùng lại ở nhiều buổi — không bị rút gọn hay loại trùng.
      expect(byNumber(1).objectives).toContain('Nhận diện yếu tố văn hóa liên quan đến trị liệu')
      expect(byNumber(1).agenda).toContainEqual({
        item: 'Khám phá bối cảnh văn hóa',
        minutes: expect.any(Number),
      })
      expect(byNumber(1).moduleIds).toContain('provider-m04')
      expect(byNumber(2).moduleIds).toContain('provider-m04')
    },
  )

  it('module đã chọn đi qua được serialization của useMyCurricula', async () => {
    const onSave = show()
    titleAllSessions(3)
    selectModules(1, PROVIDER_MODULE_IDS)

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => expect(onSave).toHaveBeenCalled())
    const body = toCurriculumApiBody(onSave.mock.calls[0][0])
    expect(body.sessions[0].moduleIds).toEqual(PROVIDER_MODULE_IDS)
  })

  it('buổi được bảo vệ giữ nguyên moduleIds gốc', async () => {
    const course = makeCourse({
      protectedSessionNumbers: [2],
      sessions: makeCourse().sessions.map((s, i) => ({
        ...s,
        moduleIds: i === 1 ? ['provider-m07'] : ['provider-m04'],
      })),
    })
    const onSave = show(course)

    // Buổi 1 (không bảo vệ) được sửa bình thường.
    selectModules(1, ['provider-m05'])

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => expect(onSave).toHaveBeenCalled())
    const saved = onSave.mock.calls[0][0]
    const byNumber = (n) => saved.sessions.find((s) => s.number === n)

    expect(byNumber(1).moduleIds).toEqual(['provider-m05'])
    expect(byNumber(2).moduleIds).toEqual(['provider-m07'])
  })

  it('moduleIds dạng chuỗi JSON (dữ liệu cũ) → chuẩn hoá thành mảng khi lưu', async () => {
    const course = makeCourse({
      sessions: [
        { ...makeCourse().sessions[0], moduleIds: '["provider-m04","provider-m05"]' },
        { ...makeCourse().sessions[1], moduleIds: '["provider-m04"]' },
        { ...makeCourse().sessions[2], moduleIds: '["provider-m06"]' },
      ],
    })
    const onSave = show(course)

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => expect(onSave).toHaveBeenCalled())
    const saved = onSave.mock.calls[0][0]
    const byNumber = (n) => saved.sessions.find((s) => s.number === n)

    expect(Array.isArray(byNumber(1).moduleIds)).toBe(true)
    expect(byNumber(1).moduleIds).toEqual(['provider-m04', 'provider-m05'])
    expect(byNumber(2).moduleIds).toEqual(['provider-m04'])
    expect(byNumber(3).moduleIds).toEqual(['provider-m06'])
  })
})

describe('CourseEditorModal — mỗi buổi phải có module', () => {
  it('chặn lưu khi 1 buổi sửa được chưa chọn module', async () => {
    const onSave = show()
    titleAllSessions(3)

    selectModules(1, [])
    selectModules(2, [])
    selectModules(3, [])

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => expect(screen.getByText(/chưa chọn module/)).toBeInTheDocument())
    expect(onSave).not.toHaveBeenCalled()
  })

  it('báo rõ buổi nào thiếu module', async () => {
    const onSave = show()
    titleAllSessions(3)

    selectModules(1, ['provider-m04'])
    selectModules(2, [])
    selectModules(3, ['provider-m04'])

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => expect(screen.getByText(/Buổi 2 chưa chọn module/)).toBeInTheDocument())
    expect(onSave).not.toHaveBeenCalled()
  })

  it('báo nhiều buổi thiếu module cùng lúc', async () => {
    const onSave = show()
    titleAllSessions(3)

    selectModules(1, [])
    selectModules(2, [])
    selectModules(3, [])

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() =>
      expect(screen.getByText(/Buổi 1, 2, 3 chưa chọn module/)).toBeInTheDocument(),
    )
    expect(onSave).not.toHaveBeenCalled()
  })

  it('buổi được bảo vệ chưa có module vẫn lưu được (giữ nguyên lịch sử)', async () => {
    const course = makeCourse({
      protectedSessionNumbers: [3],
      sessions: makeCourse().sessions.map((s, i) => ({
        ...s,
        // Buổi 3 là legacy: đã diễn ra, không có module.
        moduleIds: i === 2 ? [] : ['provider-m04'],
      })),
    })
    const onSave = show(course)

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => expect(onSave).toHaveBeenCalled())
    const saved = onSave.mock.calls[0][0]
    const byNumber = (n) => saved.sessions.find((s) => s.number === n)

    expect(byNumber(1).moduleIds).toEqual(['provider-m04'])
    expect(byNumber(3).moduleIds).toEqual([])
  })

  it('moduleIds thiếu / không hợp lệ ở buổi sửa được → chặn lưu, không crash', async () => {
    const course = makeCourse({
      sessions: [
        { ...makeCourse().sessions[0] },
        { ...makeCourse().sessions[1], moduleIds: null },
        { ...makeCourse().sessions[2], moduleIds: 'not-json' },
      ],
    })
    const onSave = show(course)

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => expect(screen.getByText(/chưa chọn module/)).toBeInTheDocument())
    expect(onSave).not.toHaveBeenCalled()
  })
})
