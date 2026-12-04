import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

import { SessionModuleSelect } from './session-module-select'

import { CBT_MODULE_CONTENT } from '@/features/curricula/data/cbtModuleText'
import {
  CBT_CURRICULUM_TEMPLATES,
  CBT_REFERENCE_CATALOG,
} from '@/features/curricula/data/cbtReferenceCatalog'
import { fromCurriculumApi, toCurriculumApiBody } from '@/features/curricula/data/useMyCurricula'

function TwoSessions() {
  const [sessions, setSessions] = useState([[], []])
  return sessions.map((value, index) => (
    <SessionModuleSelect
      key={index}
      value={value}
      onChange={(ids) =>
        setSessions((previous) => previous.map((item, i) => (i === index ? ids : item)))
      }
    />
  ))
}

describe('module selection per session', () => {
  it('bundles all eighteen complete textbook chapters with their original headings', () => {
    expect(Object.keys(CBT_MODULE_CONTENT)).toHaveLength(18)
    for (let number = 1; number <= 18; number += 1) {
      const content = CBT_MODULE_CONTENT[`provider-m${String(number).padStart(2, '0')}`].content
      expect(content).toMatch(new RegExp(`^## MODULE ${number}:`))
      expect(content.length).toBeGreaterThan(1500)
      expect(content).not.toContain('# TÀI LIỆU THAM KHẢO *(tr. 138')
    }
  })
  it('exposes exactly the 18 provider modules and permits reuse between sessions', () => {
    render(<TwoSessions />)
    expect(
      CBT_REFERENCE_CATALOG.modules.filter((module) => module.sourceId === 'provider-guide'),
    ).toHaveLength(18)
    const triggers = screen.getAllByRole('button', { name: /Chọn module CBT/ })
    for (const trigger of triggers) {
      fireEvent.click(trigger)
      for (const number of [4, 5, 6, 7, 8]) {
        const checkbox = screen.getByRole('checkbox', { name: new RegExp(`^Module ${number}:`) })
        fireEvent.click(checkbox)
        expect(checkbox).toBeChecked()
      }
      fireEvent.click(screen.getByRole('button', { name: 'Xong' }))
    }
    expect(screen.getAllByText('5 module đã chọn')).toHaveLength(2)
  }, 15000)

  it('searches without accents and opens textbook details without changing selection', () => {
    render(<TwoSessions />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Chọn module CBT' })[0])
    fireEvent.change(screen.getByRole('textbox', { name: 'Tìm module CBT' }), {
      target: { value: 'giai quyet van de' },
    })
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    expect(screen.getByRole('checkbox', { name: /^Module 15:/ })).not.toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Xem nội dung Module 15' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Module 15: Giải quyết vấn đề')
    expect(screen.getByRole('dialog')).toHaveTextContent('SOLVED')
    expect(screen.getByRole('dialog')).not.toHaveTextContent('Chưa có nội dung cho module này.')
    expect(screen.getByRole('dialog')).not.toHaveTextContent(/tr\.\s*\d+/)
  })

  it('renders all four imagery table columns including the clinical outcomes', () => {
    render(<TwoSessions />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Chọn module CBT' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Xem nội dung Module 16' }))
    expect(screen.getByRole('columnheader', { name: 'KẾT QUẢ' })).toBeInTheDocument()
    expect(
      screen.getByRole('cell', { name: /Tăng cường sự tự tin, giảm sự phân tâm/ }),
    ).toBeInTheDocument()
  })

  it('preserves the separate supervision points inside textbook table cells', () => {
    render(<TwoSessions />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Chọn module CBT' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Xem nội dung Module 2' }))
    const cell = screen.getByRole('cell', { name: /Cung cấp phản hồi về hiệu quả làm việc/ })
    expect(cell.querySelectorAll('br')).toHaveLength(3)
    expect(cell.innerHTML).toContain('chuyên gia<br>')
  })

  it('keeps focus inside module details and restores the picker on close', async () => {
    render(<TwoSessions />)
    const trigger = screen.getAllByRole('button', { name: 'Chọn module CBT' })[0]
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('button', { name: 'Xem nội dung Module 1' }))
    await waitFor(() => expect(screen.getByRole('dialog')).toContainElement(document.activeElement))
    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }))
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('normalizes legacy JSON module ids before serialization', () => {
    const payload = toCurriculumApiBody({
      sessions: [{ moduleIds: '["provider-m04","provider-m04","provider-m05"]' }],
    })
    expect(payload.sessions[0].moduleIds).toEqual(['provider-m04', 'provider-m05'])
  })

  it('removes an individual selection and respects the disabled state', () => {
    const { rerender } = render(
      <SessionModuleSelect value={['provider-m04']} onChange={() => {}} disabled />,
    )
    expect(screen.getByRole('button', { name: 'Chọn module CBT' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bỏ Module 4' })).toBeDisabled()
    rerender(
      <SessionModuleSelect
        value={['provider-m04']}
        onChange={(ids) => {
          expect(ids).toEqual([])
        }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ Module 4' }))
  })

  it('preserves multiple modules through API serialization and parsing', () => {
    const template = CBT_CURRICULUM_TEMPLATES[0]
    const payload = toCurriculumApiBody(template)
    expect(payload.sessions[0].moduleIds).toEqual([
      'provider-m04',
      'provider-m05',
      'provider-m06',
      'provider-m07',
      'provider-m08',
    ])
    const restored = fromCurriculumApi({
      ...payload,
      sessions: payload.sessions.map((session) => ({
        ...session,
        moduleIds: JSON.stringify(session.moduleIds),
      })),
    })
    expect(restored.sessions[0].moduleIds).toEqual(payload.sessions[0].moduleIds)
  })
})
