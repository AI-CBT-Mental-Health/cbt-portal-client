import { cn } from '@/lib/utils'

const TONES = {
  rose: 'border-rose-200 bg-rose-50',
  amber: 'border-amber-200 bg-amber-50',
  emerald: 'border-emerald-200 bg-emerald-50',
  slate: 'border-slate-200 bg-slate-50',
}

/**
 * @file EditorialCallout — khối nhấn nhẹ (lý do từ chối, cảnh báo, ghi chú).
 *
 * Hộp bo góc với nền nhạt cùng tông viền. Nhãn là chữ thường weight 600 (không
 * uppercase: chữ hoa tiếng Việt có dấu khó đọc ở cỡ nhỏ).
 *
 * @example
 *   <EditorialCallout tone="rose" label="Lý do từ chối" message="Lịch bận 14h." />
 */
export function EditorialCallout({ tone = 'rose', label, message, children, className }) {
  return (
    <aside
      className={cn(
        'rounded-xl border px-4 py-3 text-sm leading-relaxed',
        TONES[tone] ?? TONES.rose,
        className,
      )}
      role={tone === 'rose' || tone === 'amber' ? 'note' : undefined}
    >
      {label && <div className="mb-0.5 text-xs font-semibold text-slate-700">{label}</div>}
      <p className="text-slate-700">{message ?? children}</p>
    </aside>
  )
}
