import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { MultiSelect } from '@/components/ui/multi-select'

describe('probe2', () => {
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
    const trigger = document.querySelector('#q')
    console.log('TRIGGER accessible name (labelledby wins):', trigger?.getAttribute('aria-labelledby'))
    fireEvent.click(screen.getByRole('button', { name: 'Chọn' }))
    const dlg = document.querySelector('[role="dialog"]')
    const labelledby = dlg?.getAttribute('aria-labelledby')
    const target = labelledby ? document.getElementById(labelledby) : null
    console.log('POPOVER labelledby id:', labelledby)
    console.log('POPOVER labelledby target textContent:', JSON.stringify(target?.textContent))
    console.log('POPOVER target tag:', target?.tagName)
  })

  it('value containing stale entries', () => {
    const onChange = vi.fn()
    render(
      <MultiSelect
        id="q2"
        options={[{ value: 'A', label: 'A' }]}
        value={['A', 'GHOST']}
        onChange={onChange}
      />,
    )
    console.log('CHIPS:', Array.from(document.querySelectorAll('span')).map((s) => s.textContent).filter((t) => t?.includes('GHOST')))
  })
})
