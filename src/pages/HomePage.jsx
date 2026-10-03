import { Link } from 'react-router-dom'
import {
  Brain,
  MessageCircle,
  ClipboardList,
  BookOpen,
  Phone,
  Shield,
  Clock,
  Sparkles,
  ArrowRight,
  Heart,
} from 'lucide-react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  Counter,
  DecorativeBlob,
  SectionHeading,
} from '@/components/ui'

const SERVICES = [
  {
    icon: Brain,
    title: 'Trị liệu cá nhân',
    desc: 'Phiên trị liệu 1-1 với tham vấn viên được cá nhân hoá theo nhu cầu của bạn.',
  },
  {
    icon: MessageCircle,
    title: 'Chat với AI',
    desc: 'Hỗ trợ 24/7 với chatbot CBT, kèm phân tích cảm xúc và khung trị liệu phù hợp.',
  },
  {
    icon: ClipboardList,
    title: 'Đánh giá PHQ-9',
    desc: 'Sàng lọc trầm cảm chuẩn quốc tế PHQ-9, theo dõi tiến triển theo thời gian.',
  },
  {
    icon: BookOpen,
    title: 'Bài tập CBT',
    desc: 'Kho bài tập nhận thức - hành vi: nhật ký suy nghĩ, ABC, hít thở, grounding.',
  },
]

const PROGRAMS = [
  {
    tag: '8 tuần',
    title: 'Vượt qua lo âu',
    desc: 'Chương trình CBT 8 tuần cho rối loạn lo âu tổng quát.',
  },
  {
    tag: '12 tuần',
    title: 'Phục hồi sau trầm cảm',
    desc: 'Hỗ trợ chuyên sâu cho người đang và sau trầm cảm.',
  },
  {
    tag: '6 tuần',
    title: 'Quản lý stress',
    desc: 'Kỹ thuật CBT + Mindfulness cho stress công việc và cuộc sống.',
  },
]

const TESTIMONIALS = [
  {
    name: 'Nguyễn M.A.',
    text: 'CBT Portal đã giúp tôi vượt qua giai đoạn khó khăn nhất. Tham vấn viên rất tâm huyết, các bài tập thực hành rõ ràng và dễ áp dụng.',
  },
  {
    name: 'Trần V.B.',
    text: 'Các bài tập CBT rất thực tế. Tôi áp dụng được ngay vào công việc và cuộc sống hàng ngày. Sau 6 tuần tôi đã nhận ra rất nhiều pattern tiêu cực.',
  },
  {
    name: 'Lê T.C.',
    text: 'Hệ thống matching tìm được tham vấn viên rất phù hợp với tính cách và vấn đề của tôi. Cảm ơn đội ngũ CBT Portal!',
  },
]

const HOTLINES = [
  {
    name: 'Tổng đài quốc gia bảo vệ trẻ em',
    phone: '111',
    desc: '24/7 · Miễn phí · Toàn quốc',
  },
  {
    name: 'Cấp cứu y tế',
    phone: '115',
    desc: '24/7 · Khẩn cấp',
  },
  {
    name: 'Đường dây tư vấn tâm lý',
    phone: '1900 6868',
    desc: '24/7 · Hỗ trợ tâm lý',
  },
  {
    name: 'Ngày mai (Hà Nội)',
    phone: '0984 738 738',
    desc: '8h-22h · Hỗ trợ khủng hoảng',
  },
]

/**
 * @file HomePage — Marketing landing với design soul mới.
 * - Hero: gradient wash + 2 DecorativeBlobs + Counter stat row
 * - Services: 4-icon grid với hover lift
 * - Programs: 3-up gradient-border cards
 * - Testimonials: testimonial cards với quote + star
 * - Hotlines: hotline cards với red accent
 */
export function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="cbt-hero">
        <DecorativeBlob color="primary" size="xl" position="top-right" opacity={0.18} />
        <DecorativeBlob color="secondary" size="lg" position="bottom-left" opacity={0.15} />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div className="animate-fade-in-up">
              <Badge variant="brand" className="mb-4">
                <Sparkles className="h-3 w-3" /> Nền tảng sức khỏe tinh thần #1 Việt Nam
              </Badge>
              <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-[var(--color-text)] sm:text-5xl lg:text-6xl">
                Chăm sóc{' '}
                <span className="text-eduwell">sức khỏe tinh thần</span>{' '}
                cho mọi người Việt
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--color-muted)]">
                CBT Portal kết nối bạn với đội ngũ tham vấn viên chuyên môn cao, cung cấp các công cụ tự trợ giúp dựa trên
                liệu pháp nhận thức - hành vi (CBT) được chứng minh hiệu quả nhất thế giới.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/register" className="cbt-btn-pill">
                  Bắt đầu miễn phí
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/counselors" className="cbt-btn-outline-pill">
                  Tìm tham vấn viên
                </Link>
              </div>
              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[var(--color-border)] pt-6">
                <div>
                  <div className="cbt-stat-card-value text-3xl">
                    <Counter target={2500} duration={2000} suffix="+" />
                  </div>
                  <div className="cbt-stat-card-suffix">Phiên trị liệu/tháng</div>
                </div>
                <div>
                  <div className="cbt-stat-card-value text-3xl">
                    <Counter target={98} duration={1800} suffix="%" />
                  </div>
                  <div className="cbt-stat-card-suffix">Khách hài lòng</div>
                </div>
                <div>
                  <div className="cbt-stat-card-value text-3xl">
                    24/7
                  </div>
                  <div className="cbt-stat-card-suffix">Hỗ trợ khẩn cấp</div>
                </div>
              </div>
            </div>

            <div className="relative animate-fade-in-up animation-delay-200">
              <DecorativeBlob color="both" size="lg" position="top-right" opacity={0.2} />
              <Card variant="glass" className="relative overflow-hidden border-white/40 p-2 shadow-2xl">
                <CardContent className="space-y-4 p-8">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-eduwell text-white shadow-glow-brand">
                    <Brain className="h-7 w-7" />
                  </div>
                  <h3 className="text-xl font-bold">Liệu pháp CBT — Khoa học & Hiệu quả</h3>
                  <p className="text-sm leading-relaxed text-[var(--color-muted)]">
                    Cognitive Behavioral Therapy là phương pháp trị liệu được nghiên cứu kỹ lưỡng nhất, với hàng nghìn thử
                    nghiệm lâm sàng chứng minh hiệu quả trong điều trị trầm cảm, lo âu và nhiều rối loạn tâm lý khác.
                  </p>
                  <div className="flex items-center gap-2 pt-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                      <Shield className="h-4 w-4" />
                    </div>
                    <span className="text-xs text-[var(--color-muted)]">Bảo mật end-to-end · Tuân thủ Nghị định 13/2023</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="bg-[var(--color-surface-2)] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Dịch vụ"
            title={'Chương trình <em>hỗ trợ</em> toàn diện'}
            description="Đa dạng hình thức hỗ trợ từ trực tuyến đến trực tiếp, phù hợp với mọi nhu cầu và ngân sách."
            align="center"
            withDivider
          />
          <div className="cbt-stagger mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s) => {
              const Icon = s.icon
              return (
                <Card
                  key={s.title}
                  interactive
                  className="group border-[var(--color-border)] hover:border-brand-300"
                >
                  <CardContent className="space-y-3 p-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-bold">{s.title}</h3>
                    <p className="text-sm leading-relaxed text-[var(--color-muted)]">{s.desc}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* Programs */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Chương trình trị liệu"
            title={'Các lộ trình <em>cá nhân hoá</em> theo nhu cầu'}
            description="Mỗi chương trình được thiết kế bởi chuyên gia, có thời lượng cụ thể và mục tiêu rõ ràng."
            align="center"
            withDivider
          />
          <div className="cbt-stagger mt-12 grid gap-6 md:grid-cols-3">
            {PROGRAMS.map((c) => (
              <Card
                key={c.title}
                interactive
                className="group border-[var(--color-border)] hover:border-brand-300"
              >
                <CardContent className="p-6">
                  <Badge variant="info" className="mb-3">
                    {c.tag}
                  </Badge>
                  <h3 className="text-lg font-bold">{c.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">{c.desc}</p>
                  <Link
                    to="/register"
                    className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 transition-all duration-200 group-hover:gap-2 hover:text-brand-700"
                  >
                    Tìm hiểu thêm <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-[var(--color-surface-2)] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Cảm nhận"
            title={'Khách hàng <em>nói gì</em> về chúng tôi'}
            align="center"
            withDivider
          />
          <div className="cbt-stagger mt-12 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <Card key={t.name} variant="gradient-border" className="hover:-translate-y-1 hover:shadow-xl">
                <CardContent className="space-y-4 p-6">
                  <div className="text-amber-500">★★★★★</div>
                  <p className="text-sm leading-relaxed text-[var(--color-text)]">"{t.text}"</p>
                  <p className="text-sm font-semibold text-[var(--color-muted)]">— {t.name}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Hotlines */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Khẩn cấp"
            title={'Đường dây <em>hỗ trợ</em> 24/7'}
            description="Nếu bạn hoặc ai đó đang trong khủng hoảng, hãy gọi ngay các đường dây dưới đây."
            align="center"
            withDivider
          />
          <div className="cbt-stagger mt-12 grid gap-4 md:grid-cols-2">
            {HOTLINES.map((h) => (
              <div key={h.phone} className="cbt-hotline-card">
                <div className="cbt-hotline-card-icon">
                  <Phone className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="cbt-hotline-card-name">{h.name}</div>
                  <a
                    href={`tel:${h.phone.replace(/\s/g, '')}`}
                    className="cbt-hotline-card-phone block"
                  >
                    {h.phone}
                  </a>
                  <div className="cbt-hotline-card-desc">{h.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden py-24">
        <div className="absolute inset-0 bg-eduwell opacity-95" />
        <DecorativeBlob color="secondary" size="xl" position="top-left" opacity={0.2} />
        <DecorativeBlob color="primary" size="xl" position="bottom-right" opacity={0.2} />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <Heart className="mx-auto mb-6 h-12 w-12 text-white" fill="currentColor" />
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            Sẵn sàng bắt đầu hành trình chữa lành?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white/90">
            Đăng ký miễn phí, làm bài đánh giá PHQ-9 và nhận gợi ý tham vấn viên phù hợp trong vòng 5 phút.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-white px-8 py-3 font-semibold text-brand-700 shadow-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl"
            >
              Tạo tài khoản miễn phí
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="cbt-btn-outline-pill border-white/60 text-white hover:bg-white/10 hover:border-white"
            >
              Liên hệ tư vấn
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
