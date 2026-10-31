import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SessionEvent } from './SessionEvent'

const render = (el) => renderToString(el)

const baseSession = {
  id: 's1',
  title: 'Buổi 3 — BA Planning & Review',
  scheduledAt: '2026-10-13T09:00:00Z',
  duration: 60,
  status: 'scheduled',
  type: 'chat',
}

describe('SessionEvent — Apple Calendar block', () => {
  it('compact: vạch trái 3px + nền tint theo trạng thái', () => {
    const html = render(<SessionEvent session={baseSession} variant="compact" />)
    expect(html).toContain('border-l-[3px]')
    expect(html).toContain('border-l-brand-500')
    expect(html).toContain('bg-brand-50')
  })

  it('là shadcn Button (press feedback scale 0.97)', () => {
    const html = render(<SessionEvent session={baseSession} variant="compact" />)
    expect(html).toMatch(/^<button/)
    expect(html).toContain('active:scale-[0.97]')
  })

  it('compact: tabular-nums cho giờ, không hover lift', () => {
    const html = render(<SessionEvent session={baseSession} variant="compact" />)
    expect(html).toContain('tabular-nums')
    expect(html).not.toContain('hover:shadow-md')
  })

  it('mỗi trạng thái có tone riêng', () => {
    const tone = (status) => render(<SessionEvent session={{ ...baseSession, status }} />)
    expect(tone('in_progress')).toContain('amber-800')
    expect(tone('completed')).toContain('emerald-800')
    expect(tone('cancelled')).toContain('line-through')
  })

  it('xung đột: ring đỏ + nhãn "Xung đột" cho trình đọc màn hình', () => {
    const html = render(<SessionEvent session={baseSession} isConflicting />)
    expect(html).toContain('ring-red-500')
    expect(html).toContain('aria-label="Xung đột"')
  })

  it('detailed: không border-2 nặng, có pill trạng thái', () => {
    const html = render(<SessionEvent session={baseSession} variant="detailed" />)
    expect(html).not.toContain('border-2')
    expect(html).toContain('rounded-full')
    expect(html).toContain('Sắp tới')
  })

  it('escape tiêu đề có ký tự &', () => {
    const html = render(<SessionEvent session={baseSession} />)
    expect(html).toContain('Buổi 3 — BA Planning &amp; Review')
  })
})
