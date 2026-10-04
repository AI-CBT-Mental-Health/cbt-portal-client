import { Link, Outlet } from 'react-router-dom'
import { Heart, Phone } from 'lucide-react'

import { TopNav } from './TopNav'
import { DecorativeBlob } from '@/components/ui'

/* Brand SVG icons (lucide-react không có Facebook/YouTube brand) */
const FacebookIcon = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M22 12.07C22 6.51 17.52 2 12 2S2 6.51 2 12.07c0 5.02 3.66 9.18 8.44 9.93v-7.02H7.9v-2.91h2.54V9.84c0-2.51 1.49-3.9 3.78-3.9 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.91h-2.33V22c4.78-.75 8.44-4.91 8.44-9.93z" />
  </svg>
)

const YoutubeIcon = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z" />
  </svg>
)

/**
 * @file PublicLayout — wrapper cho marketing pages.
 * - TopNav với scroll-color swap
 * - Rich 3-column footer (crisis hotlines + quick links + brand)
 * - Decorative blobs subtle
 */

const QUICK_LINKS = [
  { to: '/about', label: 'Giới thiệu' },
  { to: '/counselors', label: 'Tham vấn viên' },
  { to: '/articles', label: 'Bài viết' },
  { to: '/contact', label: 'Liên hệ' },
  { to: '/login', label: 'Đăng nhập' },
]

const HOTLINES = [
  {
    name: 'Đường dây tư vấn sức khỏe tâm thần',
    phone: '1800 1567',
    desc: 'Miễn phí · 24/7',
  },
  {
    name: 'Tổng đài 111 (Bộ Y tế)',
    phone: '111',
    desc: 'Tư vấn tâm lý trẻ vị thành niên',
  },
  {
    name: 'Trung tâm cấp cứu 115',
    phone: '115',
    desc: 'Cấp cứu y tế khẩn cấp',
  },
]

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="flex-1">
        <Outlet />
      </main>
      {/* 2026-10-04: PublicFooter commented out — HomePage already renders RichFooter
          (richer hotline/quicklinks block). Re-enable if other public pages need it. */}
      {/* <PublicFooter /> */}
    </div>
  )
}

function PublicFooter() {
  return (
    <footer className="cbt-footer relative overflow-hidden">
      <DecorativeBlob
        color="primary"
        size="lg"
        position="top-left"
        opacity={0.08}
      />
      <DecorativeBlob
        color="secondary"
        size="md"
        position="bottom-right"
        opacity={0.08}
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand">
                <Heart className="h-4 w-4" fill="currentColor" />
              </span>
              <span className="cbt-logo text-xl text-white">CBT Portal</span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">
              Nền tảng trị liệu nhận thức hành vi (CBT) trực tuyến, hỗ trợ sức
              khỏe tinh thần cho người Việt với đội ngũ chuyên gia được chứng
              nhận.
            </p>
            <div className="mt-5 flex items-center gap-2">
              <a
                href="https://facebook.com"
                className="cbt-social-icon"
                aria-label="Facebook"
                target="_blank"
                rel="noreferrer"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>
              <a
                href="https://youtube.com"
                className="cbt-social-icon"
                aria-label="YouTube"
                target="_blank"
                rel="noreferrer"
              >
                <YoutubeIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h5>Liên kết nhanh</h5>
            <ul className="space-y-2 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="inline-block py-0.5">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h5 className="flex items-center gap-2">
              <Phone className="h-4 w-4" /> Đường dây khẩn cấp
            </h5>
            <ul className="space-y-3 text-sm">
              {HOTLINES.map((h) => (
                <li
                  key={h.phone}
                  className="rounded-md border border-white/10 bg-white/5 p-3 transition-colors hover:border-brand-300/40 hover:bg-white/10"
                >
                  <div className="font-semibold text-white">{h.name}</div>
                  <a
                    href={`tel:${h.phone.replace(/\s/g, '')}`}
                    className="mt-0.5 inline-block text-lg font-extrabold text-brand-300 hover:text-brand-200"
                  >
                    {h.phone}
                  </a>
                  <div className="mt-0.5 text-xs text-white/60">{h.desc}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="cbt-footer-bottom">
          © 2026 CBT Portal · Hỗ trợ sức khỏe tinh thần cho người Việt ·
          Không phải dịch vụ y tế chuyên nghiệp thay thế bác sĩ.
        </div>
      </div>
    </footer>
  )
}
