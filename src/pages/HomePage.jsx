import { Link } from 'react-router-dom'

import { Badge, Button, Card, CardContent } from '@/components/ui'

const SERVICES = [
  { icon: '🧠', title: 'Trị liệu cá nhân', desc: 'Phiên trị liệu 1-1 với tham vấn viên được cá nhân hoá theo nhu cầu của bạn.' },
  { icon: '💬', title: 'Chat với AI', desc: 'Hỗ trợ 24/7 với chatbot CBT, kèm phân tích cảm xúc và khung trị liệu phù hợp.' },
  { icon: '📊', title: 'Đánh giá PHQ-9', desc: 'Sàng lọc trầm cảm chuẩn quốc tế PHQ-9, theo dõi tiến triển theo thời gian.' },
  { icon: '📝', title: 'Bài tập CBT', desc: 'Kho bài tập nhận thức - hành vi: nhật ký suy nghĩ, ABC, hít thở, grounding.' },
]

const HOTLINES = [
  { name: 'Tổng đài quốc gia bảo vệ trẻ em', phone: '111', desc: '24/7 · Miễn phí · Toàn quốc' },
  { name: 'Cấp cứu y tế', phone: '115', desc: '24/7 · Khẩn cấp' },
  { name: 'Đường dây tư vấn tâm lý', phone: '1900 6868', desc: '24/7 · Hỗ trợ tâm lý' },
  { name: 'Ngày mai (Hà Nội)', phone: '0984 738 738', desc: '8h-22h · Hỗ trợ khủng hoảng' },
]

/**
 * @file HomePage — Phase 2 marketing landing. Replaces public/home.html.
 */
export function HomePage() {
  return (
    <>
      {/* Hero */}
      <section
        className="relative isolate overflow-hidden bg-gradient-to-br from-[var(--color-brand-50)] via-white to-[var(--color-brand-50)] py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <Badge variant="brand" className="mb-4">
                Nền tảng sức khỏe tinh thần #1 Việt Nam
              </Badge>
              <h1 className="text-4xl font-bold leading-tight tracking-tight text-[var(--color-text)] sm:text-5xl">
                Chăm sóc <span className="bg-[var(--gradient-eduwell)] bg-clip-text text-transparent">sức khỏe tinh thần</span> cho mọi người Việt
              </h1>
              <p className="mt-6 text-lg text-[var(--color-muted)]">
                CBT Portal kết nối bạn với đội ngũ tham vấn viên chuyên môn cao, cung cấp các công cụ tự trợ giúp dựa trên
                liệu pháp nhận thức - hành vi (CBT) được chứng minh hiệu quả nhất thế giới.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/register">
                  <Button variant="brand" size="lg">
                    Bắt đầu miễn phí
                  </Button>
                </Link>
                <Link to="/counselors">
                  <Button variant="outline" size="lg">
                    Tìm tham vấn viên
                  </Button>
                </Link>
              </div>
              <div className="mt-8 flex items-center gap-6 text-sm text-[var(--color-muted)]">
                <div>
                  <div className="text-2xl font-semibold text-[var(--color-text)]">2,500+</div>
                  <div>Phiên trị liệu/tháng</div>
                </div>
                <div>
                  <div className="text-2xl font-semibold text-[var(--color-text)]">98%</div>
                  <div>Khách hài lòng</div>
                </div>
                <div>
                  <div className="text-2xl font-semibold text-[var(--color-text)]">24/7</div>
                  <div>Hỗ trợ khẩn cấp</div>
                </div>
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-0 -z-10 rounded-3xl bg-[var(--gradient-eduwell)] opacity-20 blur-3xl" />
              <Card className="border-2">
                <CardContent className="space-y-4 p-8">
                  <div className="text-5xl">🧠</div>
                  <h3 className="text-xl font-semibold">Liệu pháp CBT — Khoa học & Hiệu quả</h3>
                  <p className="text-sm text-[var(--color-muted)]">
                    Cognitive Behavioral Therapy là phương pháp trị liệu được nghiên cứu kỹ lưỡng nhất, với hàng nghìn thử
                    nghiệm lâm sàng chứng minh hiệu quả trong điều trị trầm cảm, lo âu và nhiều rối loạn tâm lý khác.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="bg-[var(--color-surface-2)] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Dịch vụ của chúng tôi</h2>
            <p className="mt-4 text-lg text-[var(--color-muted)]">
              Đa dạng hình thức hỗ trợ từ trực tuyến đến trực tiếp, phù hợp với mọi nhu cầu
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s) => (
              <Card key={s.title} className="transition-shadow hover:shadow-lg">
                <CardContent className="space-y-3 p-6">
                  <div className="text-4xl">{s.icon}</div>
                  <h3 className="text-lg font-semibold">{s.title}</h3>
                  <p className="text-sm text-[var(--color-muted)]">{s.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Programs */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Chương trình trị liệu</h2>
            <p className="mt-4 text-lg text-[var(--color-muted)]">
              Các chương trình được thiết kế theo nhu cầu cụ thể
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { tag: '8 tuần', title: 'Vượt qua lo âu', desc: 'Chương trình CBT 8 tuần cho rối loạn lo âu tổng quát.' },
              { tag: '12 tuần', title: 'Phục hồi sau trầm cảm', desc: 'Hỗ trợ chuyên sâu cho người đang và sau trầm cảm.' },
              { tag: '6 tuần', title: 'Quản lý stress', desc: 'Kỹ thuật CBT + Mindfulness cho stress công việc và cuộc sống.' },
            ].map((c) => (
              <Card key={c.title}>
                <CardContent className="p-6">
                  <Badge variant="info" className="mb-3">
                    {c.tag}
                  </Badge>
                  <h3 className="text-lg font-semibold">{c.title}</h3>
                  <p className="mt-2 text-sm text-[var(--color-muted)]">{c.desc}</p>
                  <Link to="/register" className="mt-4 inline-block text-sm font-medium text-[var(--color-brand-600)] hover:underline">
                    Tìm hiểu thêm →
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
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Cảm nhận từ khách hàng</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { name: 'Nguyễn M.A.', text: 'CBT Portal đã giúp tôi vượt qua giai đoạn khó khăn nhất. Tham vấn viên rất tâm huyết.' },
              { name: 'Trần V.B.', text: 'Các bài tập CBT rất thực tế. Tôi áp dụng được ngay vào công việc và cuộc sống hàng ngày.' },
              { name: 'Lê T.C.', text: 'Hệ thống matching tìm được tham vấn viên rất phù hợp. Cảm ơn đội ngũ!' },
            ].map((t, i) => (
              <Card key={i}>
                <CardContent className="space-y-3 p-6">
                  <div className="text-amber-500">★★★★★</div>
                  <p className="italic text-[var(--color-text)]">"{t.text}"</p>
                  <p className="text-sm font-medium text-[var(--color-muted)]">— {t.name}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Hotlines */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 rounded-lg border border-rose-200 bg-rose-50 p-6">
            <h3 className="text-lg font-semibold text-rose-900">🆘 Đường dây khẩn cấp</h3>
            <p className="mt-2 text-sm text-rose-800">
              Nếu bạn hoặc ai đó đang trong khủng hoảng, hãy gọi ngay các đường dây dưới đây.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {HOTLINES.map((h) => (
              <div
                key={h.phone}
                className="flex items-start gap-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm"
              >
                <div className="text-2xl">📞</div>
                <div className="flex-1">
                  <h4 className="font-semibold">{h.name}</h4>
                  <div className="mt-1 text-xl font-bold text-[var(--color-brand-700)]">{h.phone}</div>
                  <p className="text-sm text-[var(--color-muted)]">{h.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}