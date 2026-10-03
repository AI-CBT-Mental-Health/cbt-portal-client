import { Outlet } from 'react-router-dom'
import { Heart } from 'lucide-react'

import { Card } from '@/components/ui'
import { TopNav } from './TopNav'
import { DecorativeBlob } from '@/components/ui'

/**
 * @file AuthLayout — 2-column split layout cho /login, /register.
 * - Left col: form card centered
 * - Right col: decorative gradient blob + brand showcase
 */
export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-surface-2)]">
      <TopNav />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-12">
        {/* Decorative blobs */}
        <DecorativeBlob
          color="primary"
          size="xl"
          position="top-left"
          opacity={0.25}
        />
        <DecorativeBlob
          color="secondary"
          size="lg"
          position="bottom-right"
          opacity={0.2}
        />

        <div className="relative grid w-full max-w-5xl gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Left column: form */}
          <div className="flex items-center justify-center">
            <Card
              variant="default"
              className="w-full max-w-md border-[var(--color-border)]/80 bg-white/95 p-6 shadow-2xl backdrop-blur-md sm:p-8"
            >
              <Outlet />
            </Card>
          </div>

          {/* Right column: brand showcase */}
          <div className="hidden lg:flex lg:flex-col lg:justify-center">
            <div className="cbt-section-heading" data-divider="true">
              <h6>Chào mừng bạn</h6>
              <h4>
                Bắt đầu hành trình{' '}
                <em>chữa lành</em> cùng chuyên gia
              </h4>
              <p>
                CBT Portal kết nối bạn với đội ngũ tham vấn viên được chứng nhận,
                cung cấp chương trình trị liệu nhận thức hành vi (CBT) cá nhân
                hóa, hoàn toàn bảo mật.
              </p>
            </div>

            <ul className="mt-8 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  ✓
                </span>
                <span>Đánh giá PHQ-9 tự động, theo dõi tiến trình theo thời gian</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  ✓
                </span>
                <span>Chat với chuyên gia mọi lúc, bảo mật end-to-end</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  ✓
                </span>
                <span>Bài tập CBT hàng ngày được cá nhân hóa theo mức độ trầm cảm</span>
              </li>
            </ul>

            <div className="cbt-crisis-banner mt-10">
              <div className="cbt-crisis-banner-icon">
                <Heart className="h-4 w-4" fill="currentColor" />
              </div>
              <div>
                <div className="font-semibold text-red-900">Đang khủng hoảng?</div>
                <div className="text-sm text-red-800">
                  Gọi ngay đường dây tư vấn{' '}
                  <a href="tel:18001567" className="font-bold underline">
                    1800 1567
                  </a>{' '}
                  (miễn phí, 24/7)
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
