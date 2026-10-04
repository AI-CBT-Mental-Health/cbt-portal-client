import { Link } from 'react-router-dom'
import { Heart, Mail, MapPin, Phone } from 'lucide-react'

import { DecorativeBlob } from '@/components/ui'

/**
 * @file RichFooter — 3-column footer với brand + nav + contact + social.
 * Pattern từ 573 footer với social icons + dark theme.
 */
/**
 * Icon mạng xã hội — path SVG của Font Awesome (license CC BY 4.0).
 * Chưa có URL thật nên render thành `<button>`; xem giải thích tại chỗ dùng.
 */
const SOCIAL_ICONS = [
  {
    label: 'Facebook',
    path: 'M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5 3.66 9.15 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.51 1.49-3.9 3.78-3.9 1.1 0 2.24.2 2.24.2v2.46H15.2c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.45 2.91h-2.33V22c4.78-.79 8.43-4.94 8.43-9.94z',
  },
  {
    label: 'YouTube',
    path: 'M21.58 7.19c-.23-.86-.91-1.54-1.77-1.77C18.25 5 12 5 12 5s-6.25 0-7.81.42c-.86.23-1.54.91-1.77 1.77C2 8.75 2 12 2 12s0 3.25.42 4.81c.23.86.91 1.54 1.77 1.77C5.75 19 12 19 12 19s6.25 0 7.81-.42c.86-.23 1.54-.91 1.77-1.77C22 15.25 22 12 22 12s0-3.25-.42-4.81zM10 15V9l5 3-5 3z',
  },
  {
    label: 'LinkedIn',
    path: 'M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z',
  },
  {
    label: 'Zalo',
    path: 'M12 2C6.48 2 2 6.04 2 11c0 2.87 1.4 5.42 3.6 7.13L4.5 22l4.07-1.91c1.07.36 2.23.59 3.43.59 5.52 0 10-4.04 10-9s-4.48-9-10-9z',
  },
]

const FOOTER_NAV = [
  {
    title: 'Sức khỏe tinh thần',
    links: [
      { label: 'Đánh giá PHQ-9', href: '/register' },
      { label: 'Bài viết chuyên môn', href: '/articles' },
      { label: 'Bài tập CBT', href: '/articles?cat=CBT' },
      { label: 'Mindfulness', href: '/articles?cat=Mindfulness' },
    ],
  },
  {
    title: 'Dịch vụ',
    links: [
      { label: 'Trị liệu cá nhân', href: '/counselors' },
      { label: 'Chương trình trị liệu', href: '/counselors' },
      { label: 'Chat với AI', href: '/register' },
      { label: 'Bảng giá', href: '/about' },
    ],
  },
  {
    title: 'Công ty',
    links: [
      { label: 'Về chúng tôi', href: '/about' },
      { label: 'Liên hệ', href: '/contact' },
      { label: 'Điều khoản sử dụng', href: '/about' },
      { label: 'Chính sách bảo mật', href: '/about' },
    ],
  },
]

export function RichFooter() {
  return (
    <footer
      className="cbt-footer relative overflow-hidden"
      aria-label="Site footer"
    >
      <DecorativeBlob color="primary" size="lg" position="top-left" opacity={0.12} />
      <DecorativeBlob color="secondary" size="md" position="bottom-right" opacity={0.08} />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Brand column */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand">
                <Heart className="h-4 w-4" fill="currentColor" />
              </span>
              <span className="cbt-logo text-xl text-white">CBT Portal</span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-white/70">
              Nền tảng kết nối thân chủ với tham vấn viên chuyên môn cao. Sứ mệnh: chăm sóc
              sức khỏe tinh thần cho mọi người Việt Nam.
            </p>

            <ul className="mt-5 space-y-2 text-sm text-white/70">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 flex-shrink-0" />
                Tầng 5, Tòa nhà Hapro Building, 11B Cát Linh, Hà Nội
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 flex-shrink-0" />
                Hotline: 0984 738 738 (24/7)
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 flex-shrink-0" />
                hello@cbtportal.vn
              </li>
            </ul>

            {/* Social icons.
                Dùng <button> chứ không phải <a href="#">: các link mạng xã hội
                chưa có URL thật, mà `href="#"` khiến trình đọc màn hình đọc
                "Facebook, link" rồi bấm vào lại nhảy lên đầu trang — tệ hơn cả
                việc không có nút. Khi có URL thật thì đổi sang <a href> + Link. */}
            <div className="mt-5 flex items-center gap-2">
              {SOCIAL_ICONS.map(({ label, path: d }) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  className="cbt-social-icon"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                    <path d={d} />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          {/* Nav columns */}
          {FOOTER_NAV.map((col) => (
            <div key={col.title} className="lg:col-span-2">
              <h5>{col.title}</h5>
              <ul className="space-y-2 text-sm">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link to={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Trust badges mini */}
          <div className="lg:col-span-2">
            <h5>Chứng nhận</h5>
            <ul className="space-y-2 text-xs text-white/70">
              <li className="flex items-center gap-1.5">
                <span className="text-emerald-300">●</span> Tuân thủ NĐ 13/2023
              </li>
              <li className="flex items-center gap-1.5">
                <span className="text-emerald-300">●</span> HIPAA-equivalent
              </li>
              <li className="flex items-center gap-1.5">
                <span className="text-emerald-300">●</span> ISO 27001 (đang đạt)
              </li>
              <li className="flex items-center gap-1.5">
                <span className="text-emerald-300">●</span> Bộ Y tế cấp phép
              </li>
            </ul>
          </div>
        </div>

        <div className="cbt-footer-bottom">
          <p>
            © 2026 CBT Portal. All rights reserved. · Phát triển với <Heart className="inline h-3 w-3 text-rose-400" fill="currentColor" /> bởi đội ngũ CBT Portal.
          </p>
        </div>
      </div>
    </footer>
  )
}
