import { Link } from 'react-router-dom'
import { AlertTriangle, Phone, Shield } from 'lucide-react'

import { Button } from '@/components/ui'

/**
 * @file CrisisBanner — Red emergency banner cho high-risk users.
 * Pattern 2026: phải có crisis disclaimer prominent, đặc biệt cho mental health.
 */
export function CrisisBanner() {
  return (
    <section className="bg-emergency py-6" aria-label="Khẩn cấp">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="cbt-crisis-banner flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-5 sm:p-6">
          <div className="cbt-crisis-banner-icon flex-shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>

          <div className="flex-1">
            <h3 className="text-base font-bold text-red-900 sm:text-lg">
              Đang trong khủng hoảng? Bạn không đơn độc.
            </h3>
            <p className="mt-1 text-sm text-red-800">
              Nếu bạn hoặc ai đó có ý nghĩ tự làm hại bản thân, hãy gọi NGAY các đường dây
              khẩn cấp bên dưới. CBT Portal không thay thế dịch vụ cấp cứu y tế.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:flex-shrink-0">
            <a
              href="tel:115"
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white shadow-md transition-transform duration-200 hover:scale-105 hover:bg-red-700"
            >
              <Phone className="h-4 w-4" />
              115 — Cấp cứu
            </a>
            <a
              href="tel:0984738738"
              className="inline-flex items-center gap-2 rounded-lg border-2 border-red-600 bg-white px-4 py-2 text-sm font-bold text-red-700 transition-colors duration-200 hover:bg-red-50"
            >
              <Phone className="h-4 w-4" />
              0984 738 738
            </a>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-lg bg-white/60 px-3 py-2 text-xs font-semibold text-red-800 transition-colors duration-200 hover:bg-white"
            >
              <Shield className="h-3.5 w-3.5" />
              Xem thêm
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
