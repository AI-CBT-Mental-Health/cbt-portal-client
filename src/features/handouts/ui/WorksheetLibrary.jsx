import { useState } from 'react'

import {
  Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui'
import { buildWorksheetSnapshot } from '@/features/curricula/domain/worksheetAssignment'
import { WorksheetForm } from '@/features/curricula/ui/WorksheetForm'
import { useCreatePersonalHandoutCopy } from '../data/useHandouts'
import { HANDOUT_CATEGORIES, HANDOUT_PHASES, STATIC_HANDOUTS, filterHandouts } from '../data/staticHandouts'

export function WorksheetLibrary({ items = STATIC_HANDOUTS, selectedId, onSelect }) {
  const [filters, setFilters] = useState({ query: '', category: '', source: '', phase: '' })
  const [preview, setPreview] = useState(null)
  const [answers, setAnswers] = useState({})
  const copyMutation = useCreatePersonalHandoutCopy()
  const visible = filterHandouts(items, filters)
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  if (preview) return (
    <section aria-label="Xem thử worksheet" className="min-w-0 space-y-4">
      <Button variant="outline" onClick={() => { setPreview(null); setAnswers({}) }}>Quay lại kho bài tập</Button>
      <h3 className="text-lg font-semibold">{preview.title}</h3>
      <p className="text-sm text-slate-600">{preview.description}</p>
      <WorksheetForm snapshot={buildWorksheetSnapshot(preview)} answers={answers} onChange={(id, value) => setAnswers((current) => ({ ...current, [id]: value }))} />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setAnswers({})}>Xóa nội dung thử</Button>
        {onSelect && <Button onClick={() => { onSelect(preview); setPreview(null); setAnswers({}) }}>Sử dụng bài tập này</Button>}
        {preview.scope === 'global' && <Button variant="outline" disabled={copyMutation.isPending} onClick={() => copyMutation.mutate(preview)}>{copyMutation.isPending ? 'Đang lưu…' : 'Lưu bản sao cá nhân'}</Button>}
      </div>
      {copyMutation.isSuccess && <p role="status" className="text-sm text-emerald-700">Đã lưu bản sao vào thư viện cá nhân.</p>}
      {copyMutation.error && <p role="alert" className="text-sm text-rose-700">Không thể lưu bản sao. Vui lòng thử lại.</p>}
    </section>
  )
  return (
    <section aria-label="Kho bài tập CBT" className="min-w-0 space-y-3">
      <Input aria-label="Tìm bài tập" placeholder="Tìm tên bài tập hoặc kỹ năng…" value={filters.query} onChange={(event) => change('query', event.target.value)} />
      <div className="grid gap-2 sm:grid-cols-2">
        <Filter label="Nhóm kỹ năng" value={filters.category} onChange={(value) => change('category', value)} options={HANDOUT_CATEGORIES} />
        <Filter label="Giai đoạn trị liệu" value={filters.phase} onChange={(value) => change('phase', value)} options={HANDOUT_PHASES} />
      </div>
      <p role="status" className="text-xs text-slate-500">{visible.length} bài tập phù hợp</p>
      <div className="max-h-[min(60vh,36rem)] min-h-0 space-y-2 overflow-y-auto pr-1" tabIndex={0} aria-label="Danh sách worksheet">
        {visible.map((item) => <article key={item.id} className={`min-w-0 space-y-2 rounded-md border p-3 ${selectedId === item.id ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}>
          <button type="button" aria-pressed={selectedId === item.id} className="w-full text-left text-sm font-semibold text-slate-900" onClick={() => onSelect?.(item)}>{item.title}</button>
          <p className="text-xs text-slate-600">{item.description}</p>
          <p className="text-xs text-slate-500">{HANDOUT_CATEGORIES[item.category] || item.category} · {HANDOUT_PHASES[item.phase] || item.phase} · {item.scope === 'personal' ? 'Bản cá nhân' : 'Mẫu dùng chung'}</p>
          <Button size="sm" variant="outline" onClick={() => { setPreview(item); setAnswers({}) }} aria-label={`Xem trước / làm thử: ${item.title}`}>Xem trước / làm thử</Button>
        </article>)}
        {!visible.length && <p className="py-6 text-sm text-slate-500">Không có bài tập phù hợp với bộ lọc hiện tại.</p>}
      </div>
    </section>
  )
}

function Filter({ label, value, onChange, options }) {
  return <label className="min-w-0 space-y-1 text-xs font-medium text-slate-600">{label}<Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label}><SelectValue placeholder="Tất cả" /></SelectTrigger><SelectContent><SelectItem value="all">Tất cả</SelectItem>{Object.entries(options).map(([key, text]) => <SelectItem key={key} value={key}>{text}</SelectItem>)}</SelectContent></Select></label>
}
