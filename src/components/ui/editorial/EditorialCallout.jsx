import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react'

import { Alert } from '@/components/ui/feedback'
import { cn } from '@/lib/utils'

const TONES = {
  rose: { variant: 'error', icon: ShieldAlert, iconClass: 'text-rose-600' },
  amber: { variant: 'warning', icon: AlertTriangle, iconClass: 'text-amber-600' },
  emerald: { variant: 'success', icon: CheckCircle2, iconClass: 'text-emerald-600' },
  slate: { variant: 'neutral', icon: Info, iconClass: 'text-slate-500' },
}

/**
 * @file EditorialCallout — khối nhấn nhẹ (lý do từ chối, cảnh báo, ghi chú).
 *
 * Dựng trên shadcn `Alert`: bề mặt bo 16px, nền nhạt cùng tông viền, glyph
 * trạng thái bên trái (như `CrisisNotice` của client). Nhãn là chữ thường
 * weight 600 (chữ hoa tiếng Việt có dấu khó đọc ở cỡ nhỏ).
 *
 * Chỉ tone rose/amber mang `role="note"`; lỗi tải trang nên truyền
 * `role="alert"` để screen reader đọc ngay.
 *
 * @example
 *   <EditorialCallout tone="rose" label="Lý do từ chối" message="Lịch bận 14h." />
 */
export function EditorialCallout({
  tone = 'rose',
  label,
  message,
  children,
  action,
  role,
  className,
}) {
  const t = TONES[tone] ?? TONES.rose
  const Icon = t.icon
  const resolvedRole = role ?? (tone === 'rose' || tone === 'amber' ? 'note' : undefined)

  return (
    <Alert
      variant={t.variant}
      role={resolvedRole}
      className={cn('flex items-start gap-3 rounded-2xl px-4 py-3.5 leading-relaxed', className)}
    >
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', t.iconClass)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {label && <div className="mb-0.5 text-[13px] font-semibold text-slate-900">{label}</div>}
        <div className="text-sm text-slate-700">{message ?? children}</div>
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </Alert>
  )
}
