import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { AboutPage } from './AboutPage'
import { ArticlesPage } from './ArticlesPage'
import { ContactPage } from './ContactPage'
import { CounselorsPage } from './CounselorsPage'

vi.mock('@/features/counselors/data/useCounselors', () => ({
  useCounselors: () => ({
    isLoading: false,
    data: {
      counselors: [
        {
          id: 'c-1',
          fullName: 'TS. Trần Thanh Hà',
          title: 'Tiến sĩ Tâm lý lâm sàng',
          specialty: ['Trầm cảm', 'Lo âu'],
          rating: 4.9,
          experience: 12,
          totalSessions: 800,
          pricePerSession: 450000,
          crisisCompetent: true,
        },
        {
          id: 'c-2',
          fullName: 'ThS. Phạm Quốc Đạt',
          title: 'Thạc sĩ Tham vấn',
          specialty: ['Lo âu'],
          rating: 4.7,
          experience: 8,
          totalSessions: 420,
          pricePerSession: 350000,
          crisisCompetent: false,
        },
      ],
    },
  }),
}))

vi.mock('@/features/articles/data/useArticles', () => ({
  useArticles: () => ({
    isLoading: false,
    data: [
      {
        id: 'a-1',
        title: 'Hiểu về lo âu',
        category: 'Lo âu',
        excerpt: 'Tóm tắt bài viết đầu tiên.',
        author: 'Nguyễn An',
        readTime: 6,
        image: '/images/home/atmosphere-calm.webp',
      },
      {
        id: 'a-2',
        title: 'Ngủ ngon hơn mỗi tối',
        category: 'Giấc ngủ',
        excerpt: 'Tóm tắt bài viết thứ hai.',
        author: 'Lê Bình',
        readTime: 4,
        image: null,
      },
    ],
  }),
}))

const render = (el) => renderToString(<MemoryRouter>{el}</MemoryRouter>)

const PAGES = [
  ['AboutPage', <AboutPage key="a" />],
  ['CounselorsPage', <CounselorsPage key="c" />],
  ['ArticlesPage', <ArticlesPage key="r" />],
  ['ContactPage', <ContactPage key="t" />],
]

describe.each(PAGES)('%s matches the landing design language', (_name, element) => {
  const html = render(element)

  it('uses the landing hero heading scale', () => {
    expect(html).toMatch(
      /<h1[^>]*text-\[length:clamp\(2rem,3\.2vw,2\.75rem\)\][^>]*font-semibold[^>]*tracking-\[-0\.025em\]/,
    )
  })

  it('uses a sentence-case brand eyebrow, not 11px grey micro-labels', () => {
    expect(html).toContain('text-sm font-semibold text-brand-700')
    expect(html).not.toContain('text-[11px]')
  })

  it('uses large continuous radii and no square controls', () => {
    expect(html).toMatch(/rounded-(?:lg|2xl|3xl)/)
    expect(html).not.toContain('rounded-none')
  })

  it('has exactly one h1', () => {
    expect(html.match(/<h1/g)).toHaveLength(1)
  })

  it('has no oversized display type from the old editorial style', () => {
    expect(html).not.toMatch(/text-\[(?:40|44|56|64|72|80|96)px\]/)
  })
})

describe('AboutPage', () => {
  const html = render(<AboutPage />)

  it('drops the unsourced user-count claim', () => {
    expect(html).not.toContain('12,000')
  })

  it('shows the mission photo and a counselor card link', () => {
    expect(html).toContain('/images/about/community-group.jpg')
    expect(html).toContain('href="/counselors/c-1"')
  })

  it('ends with the closing call to action', () => {
    expect(html).toContain('bg-slate-900')
    expect(html).toContain('href="/register"')
  })
})

describe('CounselorsPage', () => {
  const html = render(<CounselorsPage />)

  it('renders counselors as cards that link to the profile', () => {
    expect(html).toContain('href="/counselors/c-1"')
    expect(html).toContain('href="/counselors/c-2"')
    expect(html).toContain('Xem hồ sơ')
    expect(html).toContain('TS. Trần Thanh Hà')
  })

  it('shows the active counselor count and the filter tabs', () => {
    expect(html).toContain('Tất cả')
    expect(html).toContain('Trầm cảm')
  })

  it('no longer mixes English into the lead copy', () => {
    expect(html).not.toContain('population suitability')
  })
})

describe('ArticlesPage', () => {
  const html = render(<ArticlesPage />)

  it('renders a featured article and article cards', () => {
    expect(html).toContain('Hiểu về lo âu')
    expect(html).toContain('Ngủ ngon hơn mỗi tối')
    expect(html).toContain('href="/articles/a-1"')
    expect(html).toContain('href="/articles/a-2"')
  })

  it('falls back to initials when an article has no image', () => {
    expect(html).toContain('aria-label="Ngủ ngon hơn mỗi tối"')
  })

  it('does not leak unknown attributes onto the img element', () => {
    expect(html).not.toMatch(/<img[^>]*\scrop=/)
    expect(html).not.toMatch(/<img[^>]*\sw="/)
  })
})

describe('ContactPage', () => {
  const html = render(<ContactPage />)

  it('uses the shared input primitives without underline-only overrides', () => {
    expect(html).toContain('id="name"')
    expect(html).toContain('id="email"')
    expect(html).toContain('id="message"')
    expect(html).not.toContain('border-b border-slate-300')
    expect(html).toContain('h-11')
  })

  it('keeps the crisis hotlines reachable as tel links', () => {
    expect(html).toContain('href="tel:111"')
    expect(html).toContain('href="tel:115"')
    expect(html).toContain('href="tel:19006868"')
  })

  it('uses the same office address as the landing page', () => {
    expect(html).toContain('Hapro Building')
  })

  it('submits with a pill button', () => {
    expect(html).toMatch(
      /<button[^>]*type="submit"[^>]*rounded-lg|<button[^>]*rounded-lg[^>]*type="submit"/,
    )
  })
})
