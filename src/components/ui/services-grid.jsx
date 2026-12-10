import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { SectionHeading, SmartImage } from '@/components/ui'

/**
 * @file ServicesGrid — 4 service cards led by real photography.
 *
 * Redesign: dropped the radial gradient wash, the photo scrim, the floating
 * icon badge and the heavy hover shadow. A photo, a title, a sentence and a
 * short list is enough. Each card ends in a specific action ("Làm bài đánh
 * giá") instead of four identical "Tìm hiểu thêm" links.
 */
const SERVICES = [
  {
    id: 'individual',
    image: 'service-therapy',
    title: 'Trị liệu cá nhân 1-1',
    desc: 'Phiên trị liệu cá nhân hóa theo nhu cầu với tham vấn viên chuyên môn cao.',
    bullets: [
      '50 phút mỗi buổi',
      'Đánh giá tiến triển mỗi 4 buổi',
      'Bài tập về nhà qua ứng dụng',
      'Nhắn tin giữa các buổi',
    ],
    cta: { to: '/counselors', label: 'Chọn tham vấn viên' },
  },
  {
    id: 'chat',
    image: 'service-ai-chat',
    title: 'Trò chuyện với trợ lý CBT',
    desc: 'Hỗ trợ tức thì, gợi ý bài tập phù hợp và chuyển bạn tới tham vấn viên khi cần.',
    bullets: [
      'Trả lời trong vài giây',
      'Gợi ý bài tập theo cảm xúc',
      'Nhận biết dấu hiệu khủng hoảng',
      'Kết nối tham vấn viên khi cần',
    ],
    cta: { to: '/register', label: 'Thử trò chuyện' },
  },
  {
    id: 'assessment',
    image: 'service-assessment',
    title: 'Đánh giá 5P miễn phí',
    desc: 'Kể câu chuyện của bạn: hệ thống phân tích bối cảnh và mức độ, đề xuất tham vấn viên phù hợp.',
    bullets: [
      'Phân tích bằng AI theo mô hình 5P',
      'Báo cáo chi tiết sau khi hoàn thành',
      'Theo dõi tiến triển theo thời gian',
      'Gợi ý tham vấn viên phù hợp',
    ],
    cta: { to: '/register', label: 'Bắt đầu đánh giá' },
  },
  {
    id: 'exercises',
    image: 'service-exercises',
    title: 'Thư viện bài tập CBT',
    desc: 'Bài tập nhận thức và hành vi: nhật ký suy nghĩ, mô hình ABC, hít thở, grounding.',
    bullets: [
      'Bài tập tương tác',
      'Video hướng dẫn',
      'Theo dõi chuỗi ngày hoàn thành',
      'Cá nhân hóa theo mục tiêu',
    ],
    cta: { to: '/register', label: 'Xem bài tập' },
  },
]

export function ServicesGrid() {
  return (
    <section className="bg-slate-50 py-20 lg:py-28" aria-label="Dịch vụ">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Dịch vụ"
          title={'Chương trình <em>hỗ trợ</em> toàn diện'}
          description="Từ tự trợ giúp đến trị liệu chuyên sâu, chọn mức hỗ trợ phù hợp với nhu cầu và ngân sách của bạn."
          align="center"
        />

        <ul className="cbt-stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <li
              key={s.id}
              className="group flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-slate-900/5 transition-shadow duration-200 hover:shadow-lg"
            >
              <SmartImage
                name={s.image}
                className="aspect-[3/2] w-full"
                imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
              <div className="flex flex-1 flex-col p-6">
                <h3 className="text-lg font-semibold leading-snug text-slate-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                <ul className="mt-4 flex-1 space-y-2">
                  {s.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-sm text-slate-600">
                      <span
                        className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brand-600"
                        aria-hidden="true"
                      />
                      {b}
                    </li>
                  ))}
                </ul>
                <Link
                  to={s.cta.to}
                  className="mt-5 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-brand-700 transition-[gap,color] duration-150 hover:gap-2.5 hover:text-brand-800"
                >
                  {s.cta.label}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
