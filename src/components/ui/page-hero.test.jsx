import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { ClosingCta } from './closing-cta'
import { PageHero, PageHeroStat } from './page-hero'

const render = (el) => renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>)

describe('PageHero', () => {
  it('uses the same h1 scale as the landing hero', () => {
    const html = render(<PageHero id="t" title="Xin chào" />)
    expect(html).toMatch(
      /<h1[^>]*text-\[length:clamp\(2\.5rem,5\.5vw,4rem\)\][^>]*font-bold[^>]*tracking-\[-0\.03em\]/,
    )
  })

  it('renders a sentence-case brand eyebrow', () => {
    const html = render(<PageHero id="t" eyebrow="Liên hệ" title="x" />)
    expect(html).toContain('text-sm font-semibold text-brand-700')
    expect(html).not.toContain('uppercase')
  })

  it('renders the accent word as solid brand colour', () => {
    const html = render(<PageHero id="t" title="Người bạn có thể" em="tin." />)
    expect(html).toMatch(/<em[^>]*not-italic[^>]*text-brand-600[^>]*>tin\.<\/em>/)
  })

  it('labels the section with the heading id', () => {
    const html = render(<PageHero id="about-title" title="x" />)
    expect(html).toContain('aria-labelledby="about-title"')
    expect(html).toContain('id="about-title"')
  })

  it('renders description and aside only when provided', () => {
    const bare = render(<PageHero id="t" title="x" />)
    expect(bare).not.toContain('lg:grid-cols-12')
    const full = render(
      <PageHero id="t" title="x" description="Mô tả" aside={<PageHeroStat value={5} label="Bài viết" />} />,
    )
    expect(full).toContain('Mô tả')
    expect(full).toContain('lg:grid-cols-12')
    expect(full).toContain('Bài viết')
  })
})

describe('ClosingCta', () => {
  it('renders a dark band with primary and secondary pill links', () => {
    const html = render(
      <ClosingCta
        id="cta"
        title="Sẵn sàng?"
        description="Mô tả"
        primary={{ to: '/register', label: 'Tạo tài khoản' }}
        secondary={{ to: '/contact', label: 'Liên hệ' }}
      />,
    )
    expect(html).toContain('bg-slate-900')
    expect(html).toContain('href="/register"')
    expect(html).toContain('href="/contact"')
    expect(html).toContain('rounded-full')
    expect(html).toContain('active:scale-[0.97]')
  })

  it('omits the secondary link when not provided', () => {
    const html = render(
      <ClosingCta id="cta" title="t" primary={{ to: '/register', label: 'Đăng ký' }} />,
    )
    expect(html).not.toContain('border-white/40')
  })
})
