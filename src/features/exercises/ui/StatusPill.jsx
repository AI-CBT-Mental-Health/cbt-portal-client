const STATUS = {
  assigned: { label: 'Mới', className: 'bg-brand-50 text-brand-700' },
  in_progress: { label: 'Đang làm', className: 'bg-amber-50 text-amber-800' },
  submitted: { label: 'Đã nộp', className: 'bg-slate-900/[0.06] text-slate-700' },
  graded: { label: 'Đã chấm', className: 'bg-emerald-50 text-emerald-800' },
  revision_requested: { label: 'Cần nộp lại', className: 'bg-amber-50 text-amber-900' },
}

export function StatusPill({ status }) {
  const meta = STATUS[status] ?? { label: status, className: 'bg-slate-900/[0.06] text-slate-700' }
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  )
}
