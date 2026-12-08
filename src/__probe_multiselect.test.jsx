import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { MultiSelect } from '@/components/ui/multi-select'

describe('probe', () => {
  it('accessible names', () => {
    const onChange = vi.fn()
    render(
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
      />,
    )
    const trigger = document.querySelector('#q')
    console.log('TRIGGER aria-label:', trigger?.getAttribute('aria-label'))
    console.log('TRIGGER aria-labelledby:', trigger?.getAttribute('aria-labelledby'))
    console.log('TRIGGER tag:', trigger?.tagName)
    fireEvent.click(screen.getByRole('button', { name: 'Chọn' }))
    const boxes = screen.getAllByRole('checkbox')
    for (const b of boxes) {
      console.log('CHECKBOX name:', JSON.stringify(b.textContent))
      console.log('CHECKBOX accName:', JSON.stringify(b.getAttribute('aria-label')))
    }
    console.log('POPOVER aria-labelledby:', document.querySelector('[role="dialog"]')?.getAttribute('aria-labelledby'))
  })
})
