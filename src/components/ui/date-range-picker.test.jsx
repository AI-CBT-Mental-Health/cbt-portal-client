import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { DateRangePicker } from './date-range-picker'

import { todayRange } from '@/shared/dateRange'

function Filter() {
  const [range, setRange] = useState(todayRange)
  return <DateRangePicker value={range} onChange={setRange} />
}

describe('DateRangePicker', () => {
  it('initializes both boundaries to the local current day', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 1, 0, 15))
    expect(todayRange()).toEqual({ from: '2026-12-01', to: '2026-12-01' })
    vi.useRealTimers()
  })
  it('uses one trigger, supports all dates, and restores today', () => {
    render(<Filter />)
    const trigger = screen.getByRole('button', { name: 'Khoảng thời gian' })
    expect(screen.queryByRole('button', { name: 'Từ ngày' })).toBeNull()
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('button', { name: 'Tất cả', exact: true }))
    expect(trigger).toHaveTextContent('Tất cả thời gian')
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('button', { name: 'Hôm nay' }))
    expect(trigger).not.toHaveTextContent('Tất cả thời gian')
  })
})
