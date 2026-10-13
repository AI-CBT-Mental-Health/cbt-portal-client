import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SessionEvent } from './SessionEvent'

function render(el) {
  return renderToString(el)
}

const baseSession = {
  id: 's1',
  title: 'Buổi 3 — BA Planning & Review',
  scheduledAt: '2026-10-13T09:00:00Z',
  duration: 60,
  status: 'scheduled',
  type: 'video',
}

describe('SessionEvent — editorial style', () => {
  it('compact variant: editorial hairline left bar (border-l-2) + tone-on-tone, không gradient nặng', () => {
    const html = render(<SessionEvent session={baseSession} variant="compact" />)
    // Border-l-2 editorial pattern
    expect(html).toMatch(/border-l-2/)
    // Không gradient nặng bg-brand-50/80 (cũ) — chỉ tone-on-tone
    expect(html).not.toContain('bg-brand-50/80')
  })

  it('compact: tabular-nums cho time label', () => {
    const html = render(<SessionEvent session={baseSession} variant="compact" />)
    expect(html).toContain('tabular-nums')
  })

  it('compact: không hover:shadow-md (editorial không lift)', () => {
    const html = render(<SessionEvent session={baseSession} variant="compact" />)
    expect(html).not.toContain('hover:shadow-md')
  })

  it('compact: trạng thái scheduled có tone brand-700 + bg-white + border-l-brand-500', () => {
    const html = render(<SessionEvent session={baseSession} variant="compact" />)
    expect(html).toMatch(/border-l-brand-500/)
    expect(html).toMatch(/bg-white/)
  })

  it('compact: in_progress (amber-700), completed (emerald-700), cancelled (red-700)', () => {
    const html1 = render(
      <SessionEvent session={{ ...baseSession, status: 'in_progress' }} variant="compact" />,
    )
    expect(html1).toContain('amber-700')
    const html2 = render(
      <SessionEvent session={{ ...baseSession, status: 'completed' }} variant="compact" />,
    )
    expect(html2).toContain('emerald-700')
    const html3 = render(
      <SessionEvent session={{ ...baseSession, status: 'cancelled' }} variant="compact" />,
    )
    expect(html3).toContain('red-700')
  })

  it('compact: conflict vẫn có AlertTriangle + ring đỏ', () => {
    const html = render(
      <SessionEvent session={baseSession} variant="compact" isConflicting />,
    )
    expect(html).toContain('ring-red-500')
  })

  it('detailed variant: editorial hairline (không border-2 nặng)', () => {
    const html = render(<SessionEvent session={baseSession} variant="detailed" />)
    // Border-2 cũ nặng → border editorial hairline
    expect(html).not.toContain('border-2')
    expect(html).toMatch(/border-l-2/)
  })

  it('detailed: status pill rounded-full (giữ — đây là badge tone)', () => {
    const html = render(<SessionEvent session={baseSession} variant="detailed" />)
    expect(html).toContain('rounded-full')
  })

  it('compact: title + time hiển thị đúng (với HTML escape cho &)', () => {
    const html = render(<SessionEvent session={baseSession} variant="compact" />)
    // HTML escape: & → &amp;
    expect(html).toContain('Buổi 3 — BA Planning &amp; Review')
  })
})
