/**
 * @file Regression tests for InlineLessonEditor.
 *
 * The source program/session picker (`CbtReferencePanel`) was removed from the
 * inline editor — clinicians no longer want to copy content from a source
 * program/session while editing a live session. Only the module selector
 * (`SessionModuleSelect`) remains.
 *
 * These tests lock in that removal:
 *  - no source program/session picker is rendered,
 *  - the editor still saves the session's `moduleIds` untouched.
 */
import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { InlineLessonEditor } from './InlineLessonEditor'

const lesson = {
  number: 2,
  title: 'Buổi 2 — Thư giãn cơ tiến trình',
  durationMin: 50,
  objectives: ['Giới thiệu và thực hành thư giãn cơ tiến trình'],
  agenda: ['Thực hành thư giãn'],
  moduleIds: ['provider-m16'],
  lessonPlan: '',
  materials: [],
}

function show(overrides = {}) {
  const onSave = vi.fn()
  render(
    <InlineLessonEditor
      lesson={{ ...lesson, ...overrides }}
      onSave={onSave}
      onCancel={() => {}}
    />,
  )
  return onSave
}

describe('InlineLessonEditor — không còn bộ chọn nguồn chương trình/buổi', () => {
  it('không render bộ chọn chương trình nguồn', () => {
    show()

    expect(screen.queryByLabelText('Chương trình nguồn')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Chương trình nguồn (VA MIRECC)')).not.toBeInTheDocument()
    expect(screen.queryByText(/Nội dung lấy sẵn từ nguồn CBT/)).not.toBeInTheDocument()
  })

  it('không render bộ chọn buổi theo nguồn', () => {
    show()

    expect(screen.queryByLabelText('Buổi theo nguồn')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Sách tham chiếu module')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Module sách')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Tiêu đề theo nguồn')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Mục tiêu theo nguồn')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Agenda theo nguồn')).not.toBeInTheDocument()
  })

  it('vẫn hiển thị bộ chọn module CBT', () => {
    show()

    expect(screen.getByText('Module CBT trong buổi này')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Chọn module CBT' })).toBeInTheDocument()
  })

  it('giữ nguyên moduleIds đã lưu khi submit', async () => {
    const onSave = show()

    screen.getByRole('button', { name: 'Lưu buổi' }).click()

    await waitFor(() => expect(onSave).toHaveBeenCalled())
    expect(onSave.mock.calls[0][0].moduleIds).toEqual(['provider-m16'])
  })

  it('giữ nguyên moduleIds rỗng khi buổi chưa gắn module', async () => {
    const onSave = show({ moduleIds: [] })

    screen.getByRole('button', { name: 'Lưu buổi' }).click()

    await waitFor(() => expect(onSave).toHaveBeenCalled())
    expect(onSave.mock.calls[0][0].moduleIds).toEqual([])
  })
})
