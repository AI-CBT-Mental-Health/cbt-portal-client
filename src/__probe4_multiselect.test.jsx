import { render, screen } from '@testing-library/react'
import { describe, it, vi } from 'vitest'

import { MultiSelect } from '@/components/ui/multi-select'

describe('probe4', () => {
  it('stale value chip', () => {
    const onChange = vi.fn()
    render(
      <MultiSelect
        id="q2"
        options={[{ value: 'A', label: 'A' }]}
        value={['A', 'GHOST']}
        onChange={onChange}
      />,
    )
    const buttons = screen.getAllByRole('button')
    console.log('ALL BUTTON LABELS:', JSON.stringify(buttons.map((b) => b.textContent)))
    console.log('GHOST visible?', document.body.textContent?.includes('GHOST'))
  })
})
