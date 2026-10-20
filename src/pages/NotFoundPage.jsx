import { Link } from 'react-router-dom'

import { EditorialKeyframes } from '@/components/ui/editorial'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <EditorialKeyframes />
      <div className="ed-rise mx-auto max-w-md text-center">
        <div className="inline-flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
          <span aria-hidden="true" className="h-px w-6 bg-slate-400" />
          Lạc đường
          <span aria-hidden="true" className="h-px w-6 bg-slate-400" />
        </div>
        <div
          className="mt-6 text-[120px] font-medium leading-[0.85] tracking-[-0.04em] text-slate-900"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          404
        </div>
        <p
          className="mt-4 text-[20px] leading-relaxed text-slate-700"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Trang này không có — hoặc đã chuyển nhà.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex h-10 items-center gap-1 bg-brand-500 px-5 text-[14px] font-semibold tracking-tight text-white transition hover:bg-brand-600"
          >
            ← Về trang chủ
          </Link>
          <Link
            to="/contact"
            className="text-[14px] font-medium text-slate-700 transition hover:text-slate-900"
          >
            Báo lỗi →
          </Link>
        </div>
      </div>
    </div>
  )
}
