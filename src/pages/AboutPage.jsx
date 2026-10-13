import { Link } from 'react-router-dom'
import { Award, Heart, Shield, Sparkles, Star, Users } from 'lucide-react'

import {
  Badge,
  Card,
  CardContent,
  DecorativeBlob,
  SectionHeading,
} from '@/components/ui'
import { avatarColor, avatarInitials } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { useCounselors } from '@/features/counselors/data/useCounselors'

const VALUES = [
  {
    icon: Heart,
    title: 'Lấy con người làm trung tâm',
    desc: 'Mỗi cá nhân được đối xử với sự tôn trọng, đồng cảm và thấu hiểu sâu sắc.',
  },
  {
    icon: Shield,
    title: 'Bảo mật tuyệt đối',
    desc: 'Mọi thông tin và cuộc trò chuyện đều được mã hóa end-to-end, tuân thủ Nghị định 13/2023.',
  },
  {
    icon: Award,
    title: 'Dựa trên bằng chứng',
    desc: 'Phương pháp CBT đã được chứng minh qua hàng nghìn nghiên cứu lâm sàng trên toàn thế giới.',
  },
  {
    icon: Users,
    title: 'Đa dạng & bao trùm',
    desc: 'Dịch vụ có sẵn cho mọi người Việt, bất kể giới tính, khu vực hay hoàn cảnh kinh tế.',
  },
]

/**
 * @file AboutPage — Về chúng tôi với design soul mới.
 * - Hero gradient với 2 DecorativeBlobs
 * - Mission section với about-left-image
 * - Values 4-up với icons gradient
 * - Team grid với hover lift
 */
export function AboutPage() {
  const { data, isLoading } = useCounselors()
  const counselors = (data?.counselors || []).slice(0, 4)

  return (
    <>
      {/* Hero */}
      <section className="cbt-hero">
        <DecorativeBlob color="primary" size="lg" position="top-right" opacity={0.18} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.15} />
        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <Badge variant="brand" className="mb-4">
            <Sparkles className="h-3 w-3" /> Về chúng tôi
          </Badge>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Giới thiệu{' '}
            <span className="text-eduwell">MIND</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-[var(--color-muted)]">
            Trị liệu tâm lý cho mọi người Việt — phi lợi nhuận, dựa trên bằng chứng khoa học
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid animate-fade-in-up gap-12 md:grid-cols-2 md:items-center">
            <div className="relative">
              <div className="absolute -inset-4 -z-10 rounded-3xl bg-eduwell opacity-10 blur-2xl" />
              <img
                src="/assets/573-eduwell/images/about-left-image.png"
                alt="Về chúng tôi"
                className="relative w-full rounded-2xl shadow-2xl"
              />
            </div>
            <div className="space-y-4">
              <Badge variant="info">Sứ mệnh</Badge>
              <h2 className="text-3xl font-extrabold leading-tight sm:text-4xl">
                Trị liệu tâm lý{' '}
                <em className="text-eduwell not-italic">cho mọi người Việt</em>
              </h2>
              <p className="leading-relaxed text-[var(--color-muted)]">
                MIND ra đời với sứ mệnh phi lợi nhuận nhằm mang trị liệu nhận thức - hành vi (CBT) — phương pháp trị
                liệu tâm lý được chứng minh hiệu quả nhất thế giới — đến với mọi người Việt Nam, đặc biệt là những ai đang
                gặp khó khăn trong tiếp cận dịch vụ tâm lý chuyên nghiệp.
              </p>
              <ul className="space-y-2 text-sm text-[var(--color-text)]">
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-700">✓</span>
                  Đội ngũ tham vấn viên có chứng chỉ hành nghề
                </li>
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-700">✓</span>
                  Phương pháp CBT dựa trên bằng chứng khoa học
                </li>
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-700">✓</span>
                  Hỗ trợ 24/7 qua chatbot AI
                </li>
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-700">✓</span>
                  Bảo mật thông tin tuyệt đối
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-[var(--color-surface-2)] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Giá trị cốt lõi"
            title={'Nguyên tắc <em>định hướng</em> của chúng tôi'}
            description="Bốn giá trị làm nền tảng cho mọi hoạt động của MIND."
            align="center"
            withDivider
          />
          <div className="cbt-stagger mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => {
              const Icon = v.icon
              return (
                <Card key={v.title} interactive className="text-center">
                  <CardContent className="space-y-3 p-6">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-eduwell text-white shadow-glow-brand">
                      <Icon className="h-7 w-7" />
                    </div>
                    <h3 className="text-lg font-bold">{v.title}</h3>
                    <p className="text-sm leading-relaxed text-[var(--color-muted)]">{v.desc}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Đội ngũ"
            title={'Tham vấn viên <em>hàng đầu</em>'}
            description="Tất cả tham vấn viên đều có chứng chỉ hành nghề và được đào tạo chuyên sâu về CBT."
            align="center"
            withDivider
          />
          {isLoading ? (
            <p className="mt-8 text-center text-[var(--color-muted)]">Đang tải...</p>
          ) : (
            <div className="cbt-stagger mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {counselors.map((c) => (
                <Card key={c.id} interactive className="overflow-hidden">
                  <div className="cbt-avatar-ring mx-auto mt-5 h-32 w-32">
                    {c.avatar ? (
                      <img
                        src={toCdnUrl(c.avatar, { w: 200, h: 200, crop: 'fill', gravity: 'face' })}
                        alt={c.fullName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center text-3xl font-bold text-white"
                        style={{ backgroundColor: avatarColor(c.fullName) }}
                        aria-label={c.fullName}
                      >
                        {avatarInitials(c.fullName)}
                      </div>
                    )}
                  </div>
                  <CardContent className="p-5 text-center">
                    <h3 className="cbt-gradient-text font-bold">{c.fullName}</h3>
                    <p className="text-sm text-[var(--color-muted)]">{c.title}</p>
                    <div className="mt-3 flex items-center justify-center gap-1 text-sm">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span className="font-semibold">{c.rating}</span>
                      <span className="text-[var(--color-muted)]">· {c.totalSessions} phiên</span>
                    </div>
                    <Link
                      to={`/counselors/${c.id}`}
                      className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:text-brand-700"
                    >
                      Xem chi tiết →
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
