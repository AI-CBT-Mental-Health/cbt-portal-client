import { Heart } from 'lucide-react'
import { Outlet } from 'react-router-dom'

import { TopNav } from './TopNav'

/**
 * @file AuthLayout — 2-column split layout cho /login, /register.
 * Editorial redesign (2026-10):
 * - Bỏ 2 DecorativeBlob + bg-surface-2 (gradient lòe loẹt) → nền trắng với split
 *   ngang đơn giản + border-b.
 * - Left col: form card, white solid, border-slate-200 + shadow-sm.
 * - Right col: ảnh hero_banner_bg.jpg với scrim + serif heading + editorial
 *   checklist.
 * - Crisis banner giữ nguyên vị trí (safety-critical, pattern 2026).
 */
export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <TopNav />
      <main className="relative flex flex-1 items-stretch overflow-hidden">
        <div className="grid w-full lg:grid-cols-2">
          {/* Left column: form */}
          <div className="flex items-center justify-center border-b border-slate-200 px-4 py-12 sm:px-6 lg:border-b-0 lg:border-r lg:px-12 lg:py-16">
            <div className="w-full max-w-md border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <Outlet />
            </div>
          </div>

          {/* Right column: brand showcase với ảnh nền.
              Background: /images/login_bg.jpg — ảnh cabin view núi, sáng và
              thoáng nên chữ trắng + scrim tối đọc rõ. */}
          <div
            className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between"
            style={{
              backgroundImage: 'url(/images/login_bg.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            {/* Scrim tối + gradient dọc để chữ trắng đọc rõ */}
            <div
              className="absolute inset-0"
              aria-hidden="true"
              style={{
                background:
                  'linear-gradient(180deg, rgba(15,23,42,0.55) 0%, rgba(15,23,42,0.35) 50%, rgba(15,23,42,0.7) 100%)',
              }}
            />

            <div className="relative flex h-full flex-col justify-between p-12 text-white">
              {/* Top: brand line */}
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/70">
                  MIND
                </div>
                <div className="mt-1 text-sm text-white/80">Trị liệu nhận thức hành vi</div>
              </div>

              {/* Middle: heading + checklist */}
              <div className="my-auto max-w-md">
                <h2
                  className="text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-white"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Bắt đầu hành trình{' '}
                  <em className="italic text-amber-200">chữa lành</em>{' '}
                  cùng chuyên gia.
                </h2>
                <p className="mt-5 text-[15px] leading-relaxed text-white/80">
                  MIND kết nối bạn với đội ngũ tham vấn viên được chứng nhận,
                  cung cấp chương trình CBT cá nhân hoá, hoàn toàn bảo mật.
                </p>

                <ul className="mt-8 space-y-3.5 text-sm text-white/90">
                  {[
                    'Đánh giá PHQ-9 tự động, theo dõi tiến trình theo thời gian',
                    'Chat với chuyên gia mọi lúc, bảo mật end-to-end',
                    'Bài tập CBT hàng ngày được cá nhân hoá theo mức độ trầm cảm',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-3">
                      <span className="mt-1 inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-300" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom: crisis banner inline */}
              <div className="border-l-2 border-red-300 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="flex items-start gap-3">
                  <Heart className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-200" fill="currentColor" aria-hidden="true" />
                  <div className="text-sm text-white/90">
                    <div className="font-semibold text-white">Đang khủng hoảng?</div>
                    <div>
                      Gọi ngay{' '}
                      <a
                        href="tel:18001567"
                        style={{ color: '#fde68a' }}
                        className="font-bold underline underline-offset-2"
                      >
                        1800 1567
                      </a>{' '}
                      (miễn phí, 24/7)
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
