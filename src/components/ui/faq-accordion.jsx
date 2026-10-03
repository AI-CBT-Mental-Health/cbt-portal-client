import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'

import { Badge, SectionHeading } from '@/components/ui'
import { useFaqs } from '@/features/home/data/useHomeData'

/**
 * @file FaqAccordion — Accordion component với smooth expand animation.
 * Pattern 2026: category filter pills + smooth height transition.
 */
export function FaqAccordion() {
  const { data: faqs = [] } = useFaqs()
  const [activeId, setActiveId] = useState(null)
  const [activeCategory, setActiveCategory] = useState('all')

  const categories = useMemo(() => {
    const set = new Set(faqs.map((f) => f.category).filter(Boolean))
    return ['all', ...Array.from(set)]
  }, [faqs])

  const filtered = activeCategory === 'all' ? faqs : faqs.filter((f) => f.category === activeCategory)

  return (
    <section
      className="relative overflow-hidden bg-[var(--color-surface-2)] py-20"
      aria-label="Câu hỏi thường gặp"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="FAQ"
          title={'Câu hỏi <em>thường gặp</em>'}
          description="Tổng hợp những thắc mắc phổ biến nhất từ thân chủ. Không tìm thấy câu trả lời? Hãy liên hệ với chúng tôi."
          align="center"
          withDivider
        />

        {/* Category filter */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActiveCategory(c)}
              className={`cbt-filter-pill ${activeCategory === c ? 'active' : ''}`}
            >
              {c === 'all' ? 'Tất cả' : c}
            </button>
          ))}
        </div>

        {/* FAQ list */}
        <div className="cbt-stagger mt-8 space-y-3">
          {filtered.map((f) => {
            const isOpen = activeId === f.id
            return (
              <div
                key={f.id}
                className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-white transition-all duration-300 hover:border-brand-300"
              >
                <button
                  type="button"
                  onClick={() => setActiveId(isOpen ? null : f.id)}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left"
                  aria-expanded={isOpen}
                >
                  <div className="flex flex-1 items-start gap-3">
                    {f.category && (
                      <Badge variant="brand" className="hidden sm:inline-flex">
                        {f.category}
                      </Badge>
                    )}
                    <span className="text-sm font-semibold text-[var(--color-text)] sm:text-base">
                      {f.question}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 flex-shrink-0 text-brand-600 transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <div
                  className="grid transition-all duration-300 ease-out"
                  style={{
                    gridTemplateRows: isOpen ? '1fr' : '0fr',
                  }}
                >
                  <div className="overflow-hidden">
                    <div className="px-5 pb-5 text-sm leading-relaxed text-[var(--color-muted)]">
                      {f.answer}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
