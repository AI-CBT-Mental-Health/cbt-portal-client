import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Brain, ClipboardList, MessageCircle } from 'lucide-react'

import { Card, CardContent, DecorativeBlob, SectionHeading } from '@/components/ui'

/**
 * @file ServicesGrid — Service cards với real PNG icons từ 573 + 4 bullets/card.
 * Pattern từ 573 services carousel, bổ sung depth cho từng service.
 */
const SERVICES = [
  {
    id: 'individual',
    icon: Brain,
    image: '/assets/573-eduwell/images/service-icon-01.png',
    title: 'Trị liệu cá nhân 1-1',
    desc: 'Phiên trị liệu cá nhân hoá theo nhu cầu với tham vấn viên chuyên môn cao.',
    bullets: [
      '50 phút / buổi, cá nhân hoá 100%',
      'Đánh giá tiến triển mỗi 4 buổi',
      'Bài tập về nhà qua app',
      'Hỗ trợ nhắn tin giữa các buổi',
    ],
    color: 'from-brand-400 to-secondary-400',
  },
  {
    id: 'chat',
    icon: MessageCircle,
    image: '/assets/573-eduwell/images/service-icon-02.png',
    title: 'Chat với AI 24/7',
    desc: 'Hỗ trợ tức thì với chatbot CBT — phân tích cảm xúc và đề xuất bài tập phù hợp.',
    bullets: [
      'Phản hồi trong vòng 3 giây',
      'Phân tích cảm xúc theo thời gian thực',
      'Phát hiện dấu hiệu khủng hoảng',
      'Kết nối tham vấn viên khi cần',
    ],
    color: 'from-emerald-400 to-teal-400',
  },
  {
    id: 'phq9',
    icon: ClipboardList,
    image: '/assets/573-eduwell/images/service-icon-03.png',
    title: 'Đánh giá PHQ-9 miễn phí',
    desc: 'Sàng lọc trầm cảm chuẩn quốc tế — 9 câu hỏi, 5 phút, bảo mật tuyệt đối.',
    bullets: [
      'Chuẩn WHO & APA',
      'Báo cáo chi tiết sau khi hoàn thành',
      'Theo dõi tiến triển theo thời gian',
      'Gợi ý tham vấn viên phù hợp',
    ],
    color: 'from-amber-400 to-rose-400',
  },
  {
    id: 'exercises',
    icon: BookOpen,
    image: '/assets/573-eduwell/images/service-icon-04.png',
    title: 'Thư viện bài tập CBT',
    desc: 'Kho bài tập nhận thức - hành vi: nhật ký suy nghĩ, ABC, hít thở, grounding.',
    bullets: [
      '40+ bài tập tương tác',
      'Video hướng dẫn chi tiết',
      'Theo dõi streak hoàn thành',
      'Cá nhân hoá theo mục tiêu',
    ],
    color: 'from-secondary-400 to-rose-400',
  },
]

export function ServicesGrid() {
  return (
    <section
      className="relative overflow-hidden py-20"
      aria-label="Dịch vụ"
    >
      {/* Gradient mesh background */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-indigo-50/70 via-white to-rose-50/60" />
      <div
        className="absolute inset-0 -z-10 opacity-50"
        style={{
          backgroundImage:
            'radial-gradient(circle at 15% 20%, rgba(99,102,241,0.10), transparent 45%), radial-gradient(circle at 85% 80%, rgba(244,63,94,0.10), transparent 45%), radial-gradient(circle at 50% 50%, rgba(20,184,166,0.06), transparent 60%)',
        }}
      />
      {/* Decorative blobs */}
      <DecorativeBlob color="primary" size="lg" position="top-left" opacity={0.12} />
      <DecorativeBlob color="secondary" size="md" position="bottom-right" opacity={0.10} />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Dịch vụ"
          title={'Chương trình <em>hỗ trợ</em> toàn diện'}
          description="Đa dạng hình thức hỗ trợ từ tự trợ giúp đến trị liệu chuyên sâu, phù hợp với mọi nhu cầu và ngân sách."
          align="center"
          withDivider
        />

        <div className="cbt-stagger mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => {
            const Icon = s.icon
            return (
              <Card
                key={s.id}
                interactive
                className="group relative h-full overflow-hidden border-[var(--color-border)] hover:border-brand-300"
              >
                {/* Top gradient banner with image — unique color per card */}
                <div className={`relative h-32 overflow-hidden bg-gradient-to-br ${s.color}`}>
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.35),transparent_60%)]" />
                  <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.1)_0%,transparent_50%)]" />
                  <img
                    src={s.image}
                    alt=""
                    aria-hidden="true"
                    className="absolute right-4 top-1/2 h-20 w-20 -translate-y-1/2 object-contain drop-shadow-md transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3"
                  />
                  <div
                    className="absolute left-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 text-brand-700 shadow-lg ring-2 ring-white/40 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                <CardContent className="space-y-3 p-6">
                  <h3 className="text-lg font-bold">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-[var(--color-muted)]">
                    {s.desc}
                  </p>
                  <ul className="space-y-1.5 pt-2">
                    {s.bullets.map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-2 text-xs text-[var(--color-muted)]"
                      >
                        <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-brand-500" />
                        {b}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/register"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 transition-all duration-200 group-hover:gap-2 hover:text-brand-700"
                  >
                    Tìm hiểu thêm
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
