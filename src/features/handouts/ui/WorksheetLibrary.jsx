import { useState } from 'react'

import {
  HANDOUT_CATEGORIES,
  HANDOUT_PHASES,
  STATIC_HANDOUTS,
  filterHandouts,
} from '../data/staticHandouts'

import { Button, Input } from '@/components/ui'
import { buildWorksheetSnapshot } from '@/features/curricula/domain/worksheetAssignment'
import { WorksheetForm } from '@/features/curricula/ui/WorksheetForm'

export function WorksheetLibrary({ items = STATIC_HANDOUTS, selectedId, onSelect }) {
  const [filters, setFilters] = useState({ query: '', category: '', source: '', phase: '' })
  const [preview, setPreview] = useState(null)
  const [answers, setAnswers] = useState({})
  const visible = filterHandouts(items, filters)
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  if (preview)
    return (
      <section aria-label="Xem thử worksheet" className="min-w-0 space-y-4">
        <Button
          variant="outline"
          onClick={() => {
            setPreview(null)
            setAnswers({})
          }}
        >
          Quay lại kho bài tập
        </Button>
        <h3 className="text-lg font-semibold">{preview.title}</h3>
        <p className="text-sm text-slate-600">{preview.description}</p>
        <p className="text-xs text-slate-500">{preview.source}</p>
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-800">
          Làm thử biểu mẫu. Nội dung nhập ở đây không được lưu hoặc gửi cho khách hàng.
        </p>
        <WorksheetForm
          snapshot={buildWorksheetSnapshot(preview)}
          answers={answers}
          onChange={(id, value) => setAnswers((current) => ({ ...current, [id]: value }))}
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAnswers({})}>
            Xóa nội dung thử
          </Button>
          {onSelect && (
            <Button
              onClick={() => {
                onSelect(preview)
                setPreview(null)
                setAnswers({})
              }}
            >
              Sử dụng bài tập này
            </Button>
          )}
        </div>
      </section>
    )
  return (
    <section aria-label="Kho bài tập CBT" className="min-w-0 space-y-3">
      <Input
        aria-label="Tìm bài tập"
        placeholder="Tìm tên bài tập hoặc kỹ năng…"
        value={filters.query}
        onChange={(event) => change('query', event.target.value)}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <Filter
          label="Nhóm kỹ năng"
          value={filters.category}
          onChange={(value) => change('category', value)}
          options={HANDOUT_CATEGORIES}
        />
        <Filter
          label="Giai đoạn trị liệu"
          value={filters.phase}
          onChange={(value) => change('phase', value)}
          options={HANDOUT_PHASES}
        />
      </div>
      <p role="status" className="text-xs text-slate-500">
        {visible.length} bài tập phù hợp
      </p>
      <div className="space-y-2">
        {visible.map((item) => (
          <article
            key={item.id}
            className={`min-w-0 space-y-2 rounded-xl border p-3 ${selectedId === item.id ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}
          >
            {onSelect ? (
              <button
                type="button"
                aria-pressed={selectedId === item.id}
                className="w-full text-left text-sm font-semibold text-slate-900"
                onClick={() => onSelect(item)}
              >
                {item.title}
              </button>
            ) : (
              <h3 className="text-sm font-semibold">{item.title}</h3>
            )}
            <p className="text-xs text-slate-600">{item.description}</p>
            <p className="text-xs text-slate-500">
              {HANDOUT_CATEGORIES[item.category]} · {HANDOUT_PHASES[item.phase]}
            </p>
            <p className="text-xs text-slate-500">Nguồn: {item.source}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPreview(item)
                setAnswers({})
              }}
              aria-label={`Xem trước / làm thử: ${item.title}`}
            >
              Xem trước / làm thử
            </Button>
          </article>
        ))}
        {!visible.length && (
          <p className="py-6 text-sm text-slate-500">
            Không có bài tập phù hợp với bộ lọc hiện tại.
          </p>
        )}
      </div>
    </section>
  )
}

function Filter({ label, value, onChange, options }) {
  return (
    <label className="min-w-0 space-y-1 text-xs font-medium text-slate-600">
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-sm"
      >
        <option value="">Tất cả</option>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  )
}
