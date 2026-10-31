/**
 * @file HotspotEditor — image hotspot editor.
 */

import { Plus, X } from 'lucide-react'

import { QuestionShell } from './QuestionShell'

import { Button, Input } from '@/components/ui'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { cn } from '@/lib/utils'

export function HotspotEditor({ question, onChange, onRemove, index }) {
  return (
    <QuestionShell
      question={question}
      type="hotspot"
      onChange={onChange}
      onRemove={onRemove}
      index={index}
    >
      <div className="space-y-1.5">
        <label
          htmlFor={`hs-${index}-image`}
          className="text-xs font-semibold text-[var(--color-muted)]"
        >
          URL hình ảnh *
        </label>
        <Input
          id={`hs-${index}-image`}
          value={question.image}
          onChange={(e) => onChange({ image: e.target.value })}
          placeholder="/images/example.jpg"
          className="h-8 text-sm"
        />
      </div>

      {question.image && (
        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-[var(--color-muted)]">
            Xem trước + Điểm nóng
          </span>
          <div className="relative inline-block max-w-full rounded border bg-brand-50/30">
            <img
              src={toCdnUrl(question.image, { w: 800, c: 'limit' })}
              alt="xem trước điểm nóng"
              className="max-h-64 max-w-full object-contain"
              onError={(e) => {
                e.target.style.display = 'none'
              }}
            />
            {question.hotspots.map((hs) => {
              const isCorrect = question.correctHotspotIds.includes(hs.id)
              return (
                <div
                  key={hs.id}
                  className={cn(
                    'absolute flex items-center justify-center rounded border-2 text-[11px] font-bold text-white',
                    isCorrect
                      ? 'border-emerald-500 bg-emerald-500/40'
                      : 'border-amber-500 bg-amber-500/40',
                  )}
                  style={{
                    left: `${hs.x}%`,
                    top: `${hs.y}%`,
                    width: `${hs.w}%`,
                    height: `${hs.h}%`,
                  }}
                >
                  {hs.label}
                </div>
              )
            })}
          </div>
          <p className="text-[11px] text-[var(--color-muted)]">
            Click "Thêm hotspot" → nhập tọa độ (%). Click vào item để toggle đúng/sai.
          </p>
        </div>
      )}

      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-[var(--color-muted)]">Điểm nóng</span>
        {question.hotspots.map((hs, i) => {
          const isCorrect = question.correctHotspotIds.includes(hs.id)
          return (
            <div key={hs.id} className="grid grid-cols-[1fr_2fr_auto] items-center gap-2">
              <Input
                value={hs.label}
                onChange={(e) => {
                  const next = [...question.hotspots]
                  next[i] = { ...next[i], label: e.target.value }
                  onChange({ hotspots: next })
                }}
                placeholder="Label"
                className="h-8 text-sm"
              />
              <div className="grid grid-cols-4 gap-1">
                <Input
                  type="number"
                  aria-label="Toạ độ x (%)"
                  value={hs.x}
                  onChange={(e) => {
                    const next = [...question.hotspots]
                    next[i] = { ...next[i], x: Number(e.target.value) }
                    onChange({ hotspots: next })
                  }}
                  placeholder="x"
                  className="h-8 rounded border px-1 text-center text-xs"
                />
                <Input
                  type="number"
                  aria-label="Toạ độ y (%)"
                  value={hs.y}
                  onChange={(e) => {
                    const next = [...question.hotspots]
                    next[i] = { ...next[i], y: Number(e.target.value) }
                    onChange({ hotspots: next })
                  }}
                  placeholder="y"
                  className="h-8 rounded border px-1 text-center text-xs"
                />
                <Input
                  type="number"
                  aria-label="Chiều rộng (%)"
                  value={hs.w}
                  onChange={(e) => {
                    const next = [...question.hotspots]
                    next[i] = { ...next[i], w: Number(e.target.value) }
                    onChange({ hotspots: next })
                  }}
                  placeholder="w"
                  className="h-8 rounded border px-1 text-center text-xs"
                />
                <Input
                  type="number"
                  aria-label="Chiều cao (%)"
                  value={hs.h}
                  onChange={(e) => {
                    const next = [...question.hotspots]
                    next[i] = { ...next[i], h: Number(e.target.value) }
                    onChange({ hotspots: next })
                  }}
                  placeholder="h"
                  className="h-8 rounded border px-1 text-center text-xs"
                />
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant={isCorrect ? 'brand' : 'outline'}
                  size="sm"
                  onClick={() => {
                    if (isCorrect) {
                      onChange({
                        correctHotspotIds: question.correctHotspotIds.filter((id) => id !== hs.id),
                      })
                    } else {
                      onChange({ correctHotspotIds: [...question.correctHotspotIds, hs.id] })
                    }
                  }}
                  className="h-7 text-xs"
                >
                  {isCorrect ? '✓ Đúng' : 'Đúng?'}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    onChange({
                      hotspots: question.hotspots.filter((_, j) => j !== i),
                      correctHotspotIds: question.correctHotspotIds.filter((id) => id !== hs.id),
                    })
                  }}
                  className="h-7 w-7 text-red-500"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )
        })}
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            onChange({
              hotspots: [
                ...question.hotspots,
                {
                  id: `${question.id}-h${question.hotspots.length + 1}-${Date.now()}`,
                  label: '',
                  x: 0,
                  y: 0,
                  w: 20,
                  h: 20,
                },
              ],
            })
          }
          className="h-7 text-xs"
        >
          <Plus className="mr-1 h-3 w-3" /> Thêm hotspot
        </Button>
      </div>
    </QuestionShell>
  )
}
