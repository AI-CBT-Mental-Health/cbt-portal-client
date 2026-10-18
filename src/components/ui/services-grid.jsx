import { ArrowRight, Brain, MessageCircle, ClipboardList, BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Card, CardContent, SectionHeading, SmartImage } from '@/components/ui'

/**
 * @file ServicesGrid — 4 service cards led by real photography.
 *
 * Redesign note: this section previously used a 128px CSS gradient banner with
 * a 4 KB `service-icon-0N.png` floating on it. At a glance that read as a
 * placeholder rather than a product, which undercut trust. Each card now leads
 * with an 800x533 CC0 photograph, keeps the lucide glyph as a small badge, and
 * drops the four-colour rainbow for a single brand accent so the grid reads as
 * one system.
 */
const SERVICES = [
  {
    id: 'individual',
    icon: Brain,
    image: 'service-therapy',
    title: 'Trị liệu cá nhân 1-1',
    desc: 'Phiên trị liệu cá nhân hoá theo nhu cầu với tham vấn viên chuyên môn cao.',
    bullets: [
      '50 phút / buổi, cá nhân hoá 100%',
      'Đánh giá tiến triển mỗi 4 buổi',
      'Bài tập về nhà qua app',
      'Hỗ trợ nhắn tin giữa các buổi',
    ],
  },
  {
    id: 'chat',
    icon: MessageCircle,
    image: 'service-ai-chat',
    title: 'Chat với AI 24/7',
    desc: 'Hỗ trợ tức thì với chatbot CBT — phân tích cảm xúc và đề xuất bài tập phù hợp.',
    bullets: [
      'Phản hồi trong vòng 3 giây',
      'Phân tích cảm xúc theo thời gian thực',
      'Phát hiện dấu hiệu khủng hoảng',
      'Kết nối tham vấn viên khi cần',
    ],
  },
  {
    id: 'phq9',
    icon: ClipboardList,
    image: 'service-assessment',
    title: 'Đánh giá PHQ-9 miễn phí',
    desc: 'Sàng lọc trầm cảm chuẩn quốc tế — 9 câu hỏi, 5 phút, bảo mật tuyệt đối.',
    bullets: [
      'Chuẩn WHO & APA',
      'Báo cáo chi tiết sau khi hoàn thành',
      'Theo dõi tiến triển theo thời gian',
      'Gợi ý tham vấn viên phù hợp',
    ],
  },
  {
    id: 'exercises',
    icon: BookOpen,
    image: 'service-exercises',
    title: 'Thư viện bài tập CBT',
    desc: 'Kho bài tập nhận thức - hành vi: nhật ký suy nghĩ, ABC, hít thở, grounding.',
    bullets: [
      '40+ bài tập tương tác',
      'Video hướng dẫn chi tiết',
      'Theo dõi streak hoàn thành',
      'Cá nhân hoá theo mục tiêu',
    ],
  },
]

export function ServicesGrid() {
  return (
    <section className="relative overflow-hidden bg-slate-50/40 py-20 lg:py-24" aria-label="Dịch vụ">
      {/* One calm wash instead of a three-layer gradient mesh + 2 blobs. */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            'radial-gradient(60rem 30rem at 15% -10%, rgba(13,148,136,0.07), transparent 60%)',
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Dịch vụ"
          title={'Chương trình <em>hỗ trợ</em> toàn diện'}
          description="Đa dạng hình thức hỗ trợ từ tự trợ giúp đến trị liệu chuyên sâu, phù hợp với mọi nhu cầu và ngân sách."
          align="center"
          withDivider
        />

        <div className="cbt-stagger mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => {
            const Icon = s.icon
            return (
              <Card
                key={s.id}
                interactive
                className="group flex h-full flex-col overflow-hidden border-slate-200 bg-white shadow-sm hover:border-teal-300 hover:shadow-xl"
              >
                {/* Real photograph, fixed 3:2 box so every card lines up. */}
                <div className="relative">
                  <SmartImage
                    name={s.image}
                    className="aspect-[3/2] w-full"
                    imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  {/* Legibility scrim + small icon badge. */}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/55 via-slate-900/10 to-transparent"
                    aria-hidden="true"
                  />
                  <div
                    className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-teal-700 shadow-md ring-1 ring-slate-900/5 backdrop-blur"
                    aria-hidden="true"
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                <CardContent className="flex flex-1 flex-col p-6">
                  <h3 className="text-lg font-bold tracking-tight text-slate-900">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                  <ul className="mt-4 space-y-2">
                    {s.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2 text-[13px] text-slate-600">
                        <span
                          className="mt-[7px] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-teal-500"
                          aria-hidden="true"
                        />
                        {b}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/register"
                    className="mt-5 inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-teal-700 transition-all duration-200 group-hover:gap-2.5 hover:text-teal-800"
                  >
                    Tìm hiểu thêm
                    <ArrowRight className="h-3.5 w-3.5" />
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
