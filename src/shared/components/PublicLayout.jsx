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
    <div className="learning-public flex min-h-screen flex-col bg-white text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Bỏ qua điều hướng
      </a>
      <div className="care-audience-bar">
        <div className="care-container flex flex-wrap items-center justify-between gap-2">
          <span>MIND · Chăm sóc sức khỏe tinh thần</span>
          <Link to="/counselors" className="hover:underline">
            Kết nối tham vấn viên
          </Link>
        </div>
      </div>
      <TopNav />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}

function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr_1.4fr]">
          <div>
            <div className="text-xl font-bold tracking-tight text-slate-900">MIND</div>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
              Trị liệu nhận thức hành vi cho người Việt, phi lợi nhuận, từ 2019.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-slate-400" aria-hidden="true" />
                hello@mind.vn
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Hà Nội
              </li>
            </ul>
          </div>

          <nav aria-label="Liên kết chân trang">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Khám phá</h2>
            <ul className="space-y-1">
              {QUICK_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="inline-flex min-h-9 items-center text-sm text-slate-600 transition-colors hover:text-brand-700"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="footer-crisis-heading">
            <h2
              id="footer-crisis-heading"
              className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900"
            >
              <Phone className="h-4 w-4 text-red-600" aria-hidden="true" />
              Cần hỗ trợ ngay?
            </h2>
            <ul className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {HOTLINES.map((h) => (
                <li key={h.phone}>
                  <a
                    href={`tel:${h.phone.replace(/\s/g, '')}`}
                    className="flex min-h-14 items-center justify-between gap-4 px-4 py-2.5 transition-colors hover:bg-slate-50 active:bg-slate-100"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-slate-800">
                        {h.name}
                      </span>
                      <span className="block text-xs text-slate-500">{h.desc}</span>
                    </span>
                    <span className="shrink-0 text-lg font-bold tabular-nums tracking-tight text-brand-700">
                      {h.phone}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500">
          <div>© 2026 MIND · Phi lợi nhuận</div>
          <div>Dữ liệu được mã hóa · Tuân thủ NĐ 13/2023</div>
        </div>
      </div>
    </footer>
  )
}
