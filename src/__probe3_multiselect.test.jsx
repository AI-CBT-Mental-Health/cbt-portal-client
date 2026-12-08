import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, vi } from 'vitest'

import { MultiSelect } from '@/components/ui/multi-select'

describe('probe3', () => {
  it('popover naming', () => {
    const onChange = vi.fn()
    render(
      <div>
        <h3 id="q-label">Hoặc chọn nhanh</h3>
        <MultiSelect
          id="q"
          ariaLabelledBy="q-label"
          placeholder="Chọn"
          options={[
            { value: 'A', label: 'Mục tiêu A', desc: 'Mô tả A' },
            { value: 'B', label: 'Mục tiêu B' },
          ]}
          value={[]}
          onChange={onChange}
        />
      </div>,
    )
    const trigger = screen.getByRole('button', { name: 'Hoặc chọn nhanh' })
    console.log('TRIGGER id attr:', trigger.getAttribute('id'))
    console.log('TRIGGER aria-label:', trigger.getAttribute('aria-label'))
    console.log('TRIGGER aria-labelledby:', trigger.getAttribute('aria-labelledby'))
    fireEvent.click(trigger)
    const dlg = document.querySelector('[role="dialog"]')
    console.log('HAS dialog role:', Boolean(dlg))
    const labelledby = dlg?.getAttribute('aria-labelledby')
    const target = labelledby ? document.getElementById(labelledby) : null
    console.log('POPOVER labelledby id:', labelledby)
    console.log('POPOVER labelledby target text:', JSON.stringify(target?.textContent))
    console.log('POPOVER labelledby target tag:', target?.tagName)
    console.log('POPOVER aria-label:', dlg?.getAttribute('aria-label'))
  })
})
