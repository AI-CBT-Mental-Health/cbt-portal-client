import { Phone, Mail, MapPin } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'

import { TopNav } from './TopNav'

const QUICK_LINKS = [
  { to: '/about', label: 'Giới thiệu' },
  { to: '/counselors', label: 'Tham vấn viên' },
  { to: '/articles', label: 'Bài viết' },
  { to: '/contact', label: 'Liên hệ' },
  { to: '/login', label: 'Đăng nhập' },
]

const HOTLINES = [
  {
    name: 'Tư vấn sức khỏe tâm thần',
    phone: '1800 1567',
    desc: 'Miễn phí · 24/7',
  },
  {
    name: 'Tổng đài 111',
    phone: '111',
    desc: 'Tâm lý trẻ vị thành niên',
  },
  {
    name: 'Cấp cứu y tế',
    phone: '115',
    desc: 'Khẩn cấp',
  },
]

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <TopNav />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}

function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        {/* Lead prose — magazine kicker */}
        <div className="ed-fade mb-16 max-w-2xl">
          <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
            Liên lạc
          </div>
          <h2
            className="mt-3 text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Một cú click cũng là một bước.
          </h2>
        </div>

        <div className="grid gap-12 md:grid-cols-3">
          <div>
            <div
              className="text-[28px] font-medium tracking-[-0.01em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              MIND
            </div>
            <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-slate-600">
              Trị liệu nhận thức hành vi cho người Việt — phi lợi nhuận, từ 2019.
            </p>
            <div className="mt-5 space-y-2 text-[13px] text-slate-600">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                hello@mind.vn
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                Hà Nội
              </div>
            </div>
          </div>

          <div>
            <div className="mb-4 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
              Liên kết
            </div>
            <ul className="space-y-2 text-[14px]">
              {QUICK_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="inline-block text-slate-700 transition hover:text-slate-900"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mb-4 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
              <Phone className="h-3.5 w-3.5" />
              Khẩn cấp
            </div>
            <ul className="space-y-4 text-[14px]">
              {HOTLINES.map((h) => (
                <li key={h.phone}>
                  <div className="text-slate-700">{h.name}</div>
                  <a
                    href={`tel:${h.phone.replace(/\s/g, '')}`}
                    className="mt-0.5 inline-block text-[26px] font-medium leading-none tracking-[-0.02em] text-slate-900 transition hover:text-brand-700"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {h.phone}
                  </a>
                  <div className="mt-0.5 text-[12px] text-slate-500">{h.desc}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 text-[12px] text-slate-500">
          <div>© 2026 MIND · Phi lợi nhuận</div>
          <div className="flex items-center gap-2 uppercase tracking-[0.16em]">
            <span>E2E encrypted</span>
            <span aria-hidden="true" className="h-px w-3 bg-slate-300" />
            <span>ND 13/2023</span>
            <span aria-hidden="true" className="h-px w-3 bg-slate-300" />
            <span>ISO 27001</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
