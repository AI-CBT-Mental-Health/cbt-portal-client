import { ChevronDown } from 'lucide-react'
import { useId, useMemo, useState } from 'react'

import { EditorialTabBar, SectionHeading } from '@/components/ui'
import { useFaqs } from '@/features/home/data/useHomeData'

/**
 * @file FaqAccordion — accessible accordion with optional category filter.
 *
 * Redesign: every question is a real disclosure (`aria-expanded` +
 * `aria-controls`, answer is a labelled region). The uppercase category label
 * that sat beside each question was removed because the tab bar above already
 * filters by category; repeating it per row doubled the noise. The answer
 * panel stays mounted and hidden with `hidden`/`inert`-equivalent semantics so
 * collapsed answers are not reachable by keyboard or screen reader.
 */
export function FaqAccordion() {
  const { data: faqs = [] } = useFaqs()
  const [activeId, setActiveId] = useState(null)
  const [activeCategory, setActiveCategory] = useState('all')
  const baseId = useId()

  const categories = useMemo(() => {
    const set = new Set(faqs.map((f) => f.category).filter(Boolean))
    return ['all', ...Array.from(set)]
  }, [faqs])

  const filtered =
    activeCategory === 'all' ? faqs : faqs.filter((f) => f.category === activeCategory)

  const tabs = categories.map((c) => ({ id: c, label: c === 'all' ? 'Tất cả' : c }))

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Câu hỏi thường gặp"
        title={'Bạn <em>muốn biết</em> điều gì?'}
        description="Không tìm thấy câu trả lời? Hãy liên hệ với chúng tôi."
        align="center"
      />

      {tabs.length > 1 && (
        <div className="mb-6">
          <EditorialTabBar tabs={tabs} active={activeCategory} onChange={setActiveCategory} />
        </div>
      )}

      <div className="divide-y divide-slate-200 border-y border-slate-200">
        {filtered.map((f) => {
          const isOpen = activeId === f.id
          const buttonId = `${baseId}-q-${f.id}`
          const panelId = `${baseId}-a-${f.id}`
          return (
            <div key={f.id}>
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  onClick={() => setActiveId(isOpen ? null : f.id)}
                  className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-base font-semibold text-slate-900 transition-colors hover:text-brand-700 active:opacity-70"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                >
                  <span className="leading-snug">{f.question}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-brand-700' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </h3>

              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!isOpen}
                className="pb-5 pr-9"
              >
                <p className="text-base leading-relaxed text-slate-600">{f.answer}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
