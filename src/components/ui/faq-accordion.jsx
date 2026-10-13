import { ChevronDown } from 'lucide-react'
import { useMemo, useState } from 'react'

import { EditorialTabBar, SectionHeading } from '@/components/ui'
import { useFaqs } from '@/features/home/data/useHomeData'

/**
 * @file FaqAccordion — Editorial-style accordion.
 * Redesign: bỏ cbt-filter-pill, dùng EditorialTabBar. Bỏ rounded-xl border
 * dày, dùng border-b subtle + line-through dọc.
 */
export function FaqAccordion() {
  const { data: faqs = [] } = useFaqs()
  const [activeId, setActiveId] = useState(null)
  const [activeCategory, setActiveCategory] = useState('all')

  const categories = useMemo(() => {
    const set = new Set(faqs.map((f) => f.category).filter(Boolean))
    return ['all', ...Array.from(set)]
  }, [faqs])

  const filtered =
    activeCategory === 'all'
      ? faqs
      : faqs.filter((f) => f.category === activeCategory)

  const tabs = categories.map((c) => ({
    id: c,
    label: c === 'all' ? 'Tất cả' : c,
  }))

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="FAQ"
        title={'Câu hỏi <em>thường gặp</em>'}
        description="Tổng hợp những thắc mắc phở biến nhất từ thân chủ. Không tìm thấy câu trả lời? Hãy liên hệ với chúng tôi."
        align="center"
        withDivider
      />

      {tabs.length > 1 && (
        <div className="mt-8">
          <EditorialTabBar
            tabs={tabs}
            active={activeCategory}
            onChange={setActiveCategory}
          />
        </div>
      )}

      {/* FAQ list */}
      <div className="mt-8 divide-y divide-slate-200 border-t border-slate-200">
        {filtered.map((f) => {
          const isOpen = activeId === f.id
          return (
            <div key={f.id}>
              <button
                type="button"
                onClick={() => setActiveId(isOpen ? null : f.id)}
                className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-slate-700"
                aria-expanded={isOpen}
              >
                <div className="flex flex-1 items-start gap-3">
                  {f.category && (
                    <span className="hidden text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500 sm:inline-flex sm:pt-1.5">
                      {f.category}
                    </span>
                  )}
                  <span
                    className={`text-[15px] font-medium leading-snug ${
                      isOpen ? 'text-slate-900' : 'text-slate-800'
                    }`}
                  >
                    {f.question}
                  </span>
                </div>
                <ChevronDown
                  className={`mt-1 h-4 w-4 flex-shrink-0 text-slate-500 transition-transform duration-300 ${
                    isOpen ? 'rotate-180 text-slate-900' : ''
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
                  <p className="pb-5 pr-10 text-sm leading-relaxed text-slate-600">
                    {f.answer}
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
