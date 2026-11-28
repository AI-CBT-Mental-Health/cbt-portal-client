import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { CounselorCard } from './counselor-card'

const counselor = {
  id: 'c-9',
  fullName: 'TS. Lê Mai Anh',
  title: 'Tiến sĩ Tâm lý',
  specialty: ['Trầm cảm', 'Lo âu', 'Mất ngủ'],
  rating: 4.8,
  experience: 10,
  totalSessions: 650,
  pricePerSession: 400000,
}

const render = (c) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <CounselorCard counselor={c} />
    </MemoryRouter>,
  )

describe('CounselorCard', () => {
  it('links to the counselor profile with press feedback', () => {
    const html = render(counselor)
    expect(html).toContain('href="/counselors/c-9"')
    expect(html).toContain('h-full')
    expect(html).toContain('hover:border-brand-500')
    expect(html).toContain('rounded-lg')
  })

  it('shows name, title and at most two specialties', () => {
    const html = render(counselor)
    expect(html).toContain('TS. Lê Mai Anh')
    expect(html).toContain('Tiến sĩ Tâm lý')
    expect(html).toContain('Trầm cảm · Lo âu')
    expect(html).not.toContain('Mất ngủ')
  })

  it('shows rating, experience, sessions and price', () => {
    const html = render(counselor)
    expect(html).toContain('4.8')
    expect(html).toContain('10')
    expect(html).toContain('650+')
    expect(html).toContain('/ buổi 50 phút')
  })

  it('omits the specialty line when there is none', () => {
    const html = render({ ...counselor, specialty: [] })
    expect(html).not.toContain('text-brand-700">Trầm')
  })
})
