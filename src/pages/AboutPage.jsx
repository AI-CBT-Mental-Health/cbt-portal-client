import { Award, Heart, Shield, Star, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

import { SmartImage } from '@/components/ui'
import {
  EditorialKeyframes,
  EditorialRow,
  EditorialRowList,
} from '@/components/ui/editorial'
import { avatarColor, avatarInitials } from '@/core/format'
import { useCounselors } from '@/features/counselors/data/useCounselors'

const VALUES = [
  {
    icon: Heart,
    title: 'Con người trước',
    desc: 'Bạn là một người, không phải một case. Mọi cuộc trò chuyện bắt đầu bằng việc lắng nghe — không phải đánh giá.',
  },
  {
    icon: Shield,
    title: 'Bảo mật từ đầu',
    desc: 'Mã hoá end-to-end. Tuân thủ Nghị định 13/2023. Không bên thứ ba nào đọc được nội dung bạn gửi.',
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

export function AboutPage() {
  const { data, isLoading } = useCounselors()
  const counselors = (data?.counselors || []).slice(0, 4)

  return (
    <>
      <EditorialKeyframes />

      {/* Hero — title lớn, drop-cap prose */}
      <section className="border-b border-slate-200">
        <div className="mx-auto max-w-4xl px-4 py-24 sm:px-6 lg:px-8">
          <div className="ed-rise text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
            Về chúng tôi
          </div>
          <h1
            className="mt-4 text-[64px] font-medium leading-[0.95] tracking-[-0.025em] text-slate-900 lg:text-[80px]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Câu chuyện
            <br />
            của{' '}
            <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
              MIND
            </em>
            .
          </h1>
          <p
            className="mt-8 text-[22px] leading-[1.5] text-slate-700"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Bắt đầu từ một nhóm bạn trẻ ở Hà Nội, sau một mùa hè mà ai cũng
            biết ai đang cần trợ giúp nhưng không biết gọi cho ai. Sáu năm sau,
            MIND là nơi hơn 12,000 người Việt tìm đến mỗi tháng.
          </p>
        </div>
      </section>

      {/* Mission — magazine spread: ảnh lớn trái, prose + bullet phải */}
      <section className="border-b border-slate-200">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="ed-rise lg:col-span-7">
            <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
              <SmartImage
                src="/images/about/community-group.jpg"
                alt="Đội ngũ MIND cùng cộng đồng thân chủ"
                w={800}
                h={600}
                crop="fill"
                className="h-full w-full object-cover"
              />
            </div>
            <p className="mt-3 text-[12px] uppercase tracking-[0.18em] text-slate-500">
              Cộng đồng MIND · 2024
            </p>
          </div>
          <div className="ed-fade flex flex-col justify-center lg:col-span-5" style={{ animationDelay: '140ms' }}>
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              Sứ mệnh
            </div>
            <h2
              className="mt-2 text-[36px] font-medium leading-[1.1] tracking-[-0.02em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Trị liệu cho mọi người Việt, không phải cho người có điều kiện.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
              MIND hoạt động phi lợi nhuận. Phí tham vấn được tính theo thu nhập
              — sinh viên và người thu nhập thấp được miễn phí hoàn toàn.
            </p>
            <ol className="mt-6 space-y-3 text-[14px] text-slate-700">
              {[
                'Tham vấn viên có chứng chỉ hành nghề',
                'Phương pháp CBT dựa trên bằng chứng',
                'Hỗ trợ 24/7 qua chatbot AI',
                'Bảo mật thông tin tuyệt đối',
              ].map((line, i) => (
                <li key={i} className="flex items-baseline gap-3">
                  <span
                    aria-hidden="true"
                    className="font-medium text-slate-400 tabular-nums"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    0{i + 1}
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Values — dark band ngắt nhịp */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="ed-rise mb-12 max-w-2xl">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              Giá trị
            </div>
            <h2
              className="mt-2 text-[40px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Bốn nguyên tắc, không phải slogan.
            </h2>
          </div>
          <EditorialRowList stagger={120} increment={80} className="border-t border-slate-200">
            {VALUES.map((v) => {
              const Icon = v.icon
              return (
                <EditorialRow key={v.title} size="lg" interactive>
                  <div className="grid grid-cols-12 items-baseline gap-4">
                    <Icon className="col-span-2 h-6 w-6 text-slate-700 sm:col-span-1" />
                    <div
                      className="col-span-10 text-[24px] font-medium tracking-[-0.01em] text-slate-900 sm:col-span-3"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {v.title}
                    </div>
                    <p className="col-span-12 text-[15px] leading-relaxed text-slate-600 sm:col-span-8">
                      {v.desc}
                    </p>
                  </div>
                </EditorialRow>
              )
            })}
          </EditorialRowList>
        </div>
      </section>

      {/* Team — gallery grid đổi sang 4-col với hover slide */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="ed-rise mb-10 flex items-end justify-between gap-6">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
                Đội ngũ
              </div>
              <h2
                className="mt-2 text-[40px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Người thật, việc thật.
              </h2>
            </div>
            <Link
              to="/counselors"
              className="hidden text-[14px] font-medium text-slate-700 transition hover:text-slate-900 sm:inline"
            >
              Xem tất cả →
            </Link>
          </div>
          {isLoading ? (
            <div className="py-10 text-center text-[14px] text-slate-400">Đang tải…</div>
          ) : (
            <EditorialRowList stagger={120} increment={60} className="border-t border-slate-200">
              {counselors.map((c) => (
                <EditorialRow key={c.id} size="lg" interactive>
                  <Link to={`/counselors/${c.id}`} className="grid grid-cols-12 items-center gap-4">
                    <div className="col-span-2 sm:col-span-1">
                      <div
                        className="flex h-12 w-12 items-center justify-center text-[14px] font-medium"
                        style={{
                          backgroundColor: avatarColor(c.fullName),
                          color: '#fff',
                        }}
                      >
                        {avatarInitials(c.fullName)}
                      </div>
                    </div>
                    <div className="col-span-10 sm:col-span-7">
                      <div
                        className="text-[18px] font-medium text-slate-900"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {c.fullName}
                      </div>
                      <div className="text-[13px] text-slate-500">{c.title}</div>
                      <div className="mt-1 flex items-center gap-3 text-[12px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {c.rating}
                        </span>
                        <span aria-hidden="true" className="h-px w-2 bg-slate-300" />
                        <span>{c.totalSessions} phiên đã thực hiện</span>
                      </div>
                    </div>
                    <div className="col-span-12 flex items-center justify-end text-[14px] font-medium text-slate-700 sm:col-span-4">
                      Hồ sơ <span className="ml-2 transition group-hover:translate-x-1">→</span>
                    </div>
                  </Link>
                </EditorialRow>
              ))}
            </EditorialRowList>
          )}
        </div>
      </section>
    </>
  )
}
