import { Award, Heart, Shield, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

import { ClosingCta } from '@/components/ui/closing-cta'
import { CounselorCard } from '@/components/ui/counselor-card'
import { EditorialKeyframes } from '@/components/ui/editorial'
import { PageHero } from '@/components/ui/page-hero'
import { SectionHeading } from '@/components/ui/section-heading'
import { SmartImage } from '@/core/uploads/SmartImage'
import { useCounselors } from '@/features/counselors/data/useCounselors'

const VALUES = [
  {
    icon: Heart,
    title: 'Con người trước',
    desc: 'Bạn là một người, không phải một case. Mọi cuộc trò chuyện bắt đầu bằng việc lắng nghe, không phải đánh giá.',
  },
  {
    icon: Shield,
    title: 'Bảo mật từ đầu',
    desc: 'Mã hoá đầu cuối. Tuân thủ Nghị định 13/2023. Không bên thứ ba nào đọc được nội dung bạn gửi.',
  },
  {
    icon: Award,
    title: 'Có cơ sở',
    desc: 'CBT được chứng minh qua hàng nghìn nghiên cứu lâm sàng. Chúng tôi không chữa bằng cảm tính.',
  },
  {
    icon: Users,
    title: 'Mở cửa',
    desc: 'Bất kể giới tính, khu vực, thu nhập. Nếu bạn cần trợ giúp, MIND không đặt rào cản.',
  },
]

const COMMITMENTS = [
  'Tham vấn viên có chứng chỉ hành nghề',
  'Phương pháp CBT dựa trên bằng chứng',
  'Hỗ trợ mọi lúc qua trợ lý CBT',
  'Bảo mật thông tin theo NĐ 13/2023',
]

export function AboutPage() {
  const { data, isLoading } = useCounselors()
  const counselors = (data?.counselors || []).slice(0, 3)

  return (
    <>
      <EditorialKeyframes />

      <PageHero
        id="about-title"
        eyebrow="Về chúng tôi"
        title="Câu chuyện của"
        em="MIND."
        description="Bắt đầu từ một nhóm bạn trẻ ở Hà Nội, sau một mùa hè mà ai cũng biết có người đang cần trợ giúp nhưng không biết gọi cho ai. MIND ra đời để việc tìm đến trị liệu bớt xa lạ hơn."
      />

      <section className="bg-white pb-20 lg:pb-28" aria-labelledby="about-mission-title">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
          <figure className="ed-rise lg:col-span-7">
            <SmartImage
              src="/images/about/community-group.jpg"
              alt="Đội ngũ MIND cùng cộng đồng thân chủ"
              loading="lazy"
              className="aspect-[4/3] w-full rounded-3xl object-cover shadow-lg ring-1 ring-slate-900/5"
            />
          </figure>

          <div className="ed-fade lg:col-span-5" style={{ animationDelay: '120ms' }}>
            <p className="text-sm font-semibold text-brand-700">Sứ mệnh</p>
            <h2
              id="about-mission-title"
              className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 lg:text-4xl"
            >
              Trị liệu cho mọi người Việt, không chỉ người có điều kiện.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              MIND hoạt động phi lợi nhuận. Phí tham vấn được tính theo thu nhập, sinh viên và người
              thu nhập thấp được miễn phí.
            </p>
            <ul className="mt-6 space-y-3">
              {COMMITMENTS.map((line) => (
                <li key={line} className="flex items-start gap-3 text-base text-slate-700">
                  <span
                    className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600"
                    aria-hidden="true"
                  />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-20 lg:py-28" aria-label="Giá trị của MIND">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Giá trị"
            title={'Bốn nguyên tắc, <em>không phải slogan</em>'}
            align="center"
          />
          <ul className="cbt-stagger grid gap-6 sm:grid-cols-2">
            {VALUES.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="rounded-3xl bg-white p-6 ring-1 ring-slate-900/5 sm:p-8">
                <Icon className="h-6 w-6 text-brand-600" aria-hidden="true" />
                <h3 className="mt-4 text-xl font-semibold tracking-[-0.01em] text-slate-900">
                  {title}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-slate-600">{desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white py-20 lg:py-28" aria-label="Đội ngũ">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Đội ngũ"
            title={'Người thật, <em>việc thật</em>'}
            align="center"
          />
          {isLoading ? (
            <p className="text-center text-slate-600" role="status">
              Đang tải…
            </p>
          ) : (
            <ul className="cbt-stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {counselors.map((c) => (
                <li key={c.id} className="flex">
                  <CounselorCard counselor={c} />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-10 text-center">
            <Link
              to="/counselors"
              className="inline-flex min-h-12 items-center rounded-full px-5 text-base font-semibold text-brand-700 transition-[transform,background-color] duration-150 hover:bg-brand-50 active:scale-[0.97]"
            >
              Xem tất cả tham vấn viên
            </Link>
          </div>
        </div>
      </section>

      <ClosingCta
        id="about-cta-title"
        title="Sẵn sàng bắt đầu?"
        description="Tạo tài khoản, làm bài PHQ-9 và nhận gợi ý tham vấn viên phù hợp. Mất khoảng 5 phút."
        primary={{ to: '/register', label: 'Tạo tài khoản' }}
        secondary={{ to: '/contact', label: 'Liên hệ với chúng tôi' }}
      />
    </>
  )
}
