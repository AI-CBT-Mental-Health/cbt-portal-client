import { Heart } from 'lucide-react'
import { Outlet } from 'react-router-dom'

import { TopNav } from './TopNav'

const BENEFITS = [
  'Đánh giá PHQ-9 tự động, theo dõi tiến trình theo thời gian',
  'Chat với chuyên gia mọi lúc, bảo mật đầu cuối',
  'Bài tập CBT hằng ngày được cá nhân hoá theo mức độ trầm cảm',
]

/**
 * @file AuthLayout — 2-column split layout cho /login, /register.
 * Apple-style: form là điểm nhấn duy nhất bên trái (card mềm, nền xám nhạt để
 * card nổi lên), bên phải là ảnh thương hiệu với scrim. Crisis banner luôn hiện
 * (safety-critical) và dùng link tel: đủ lớn để bấm.
 */
export function AuthLayout() {
  return (
    <div className="learning-auth flex min-h-screen flex-col bg-white">
      <TopNav />
      <main id="main-content" className="relative flex flex-1 items-stretch overflow-hidden">
        <div className="grid w-full lg:grid-cols-2">
          <div className="flex items-center justify-center bg-slate-50 px-4 py-10 sm:px-6 lg:px-12 lg:py-16">
            <div className="w-full max-w-md rounded-[var(--radius-card)] border border-[var(--color-border)] bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
              <Outlet />
            </div>
          </div>

          <div
            className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between"
            style={{
              backgroundImage: 'url(/images/login_bg.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div
              className="absolute inset-0"
              aria-hidden="true"
              style={{
                background:
                  'linear-gradient(180deg, rgba(15,23,42,0.55) 0%, rgba(15,23,42,0.4) 50%, rgba(15,23,42,0.75) 100%)',
              }}
            />

            <div className="relative flex h-full flex-col justify-between p-12 text-white">
              <div className="text-sm font-semibold text-white/90">
                MIND
                <span className="ml-2 font-normal text-white/70">Trị liệu nhận thức hành vi</span>
              </div>

              <div className="my-auto max-w-md">
                <h2 className="text-balance text-4xl font-bold leading-[1.1] tracking-[-0.025em] text-white xl:text-[44px]">
                  Bắt đầu hành trình chữa lành cùng chuyên gia.
                </h2>
                <p className="mt-5 text-base leading-relaxed text-white/85">
                  MIND kết nối bạn với đội ngũ tham vấn viên được chứng nhận, cung cấp chương trình
                  CBT cá nhân hoá, hoàn toàn bảo mật.
                </p>

                <ul className="mt-8 space-y-3.5 text-sm text-white/90">
                  {BENEFITS.map((line) => (
                    <li key={line} className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-white"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-3 backdrop-blur-xl">
                <div className="flex items-start gap-3">
                  <Heart
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-200"
                    fill="currentColor"
                    aria-hidden="true"
                  />
                  <div className="text-sm text-white/90">
                    <div className="font-semibold text-white">Đang khủng hoảng?</div>
                    <div>
                      Gọi ngay{' '}
                      <a
                        href="tel:18001567"
                        className="font-bold text-white underline underline-offset-2"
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
