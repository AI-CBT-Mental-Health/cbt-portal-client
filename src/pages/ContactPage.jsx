import { zodResolver } from '@hookform/resolvers/zod'
import { Mail, MapPin, Phone, Send } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { notify } from '@/components/ui/notify'
import { Button, Input, Label, Textarea } from '@/components/ui'
import { PageHero } from '@/components/ui/page-hero'

const contactSchema = z.object({
  name: z.string().min(2, 'Họ tên tối thiểu 2 ký tự'),
  email: z.string().email('Email không hợp lệ'),
  message: z.string().min(10, 'Nội dung tối thiểu 10 ký tự'),
})

const HOTLINES = [
  { name: 'Tổng đài quốc gia bảo vệ trẻ em', phone: '111' },
  { name: 'Cấp cứu y tế', phone: '115' },
  { name: 'Đường dây tư vấn tâm lý', phone: '1900 6868' },
]

const CONTACT_INFO = [
  { icon: Mail, title: 'Email', value: 'hello@mind.vn', href: 'mailto:hello@mind.vn' },
  { icon: Phone, title: 'Hotline 24/7', value: '1900 6868', href: 'tel:19006868' },
  {
    icon: MapPin,
    title: 'Văn phòng',
    value: 'Tầng 5, Hapro Building, 11B Cát Linh, Hà Nội',
  },
]

function FieldError({ error }) {
  if (!error) return null
  return (
    <p className="text-sm text-red-700" role="alert">
      {error.message}
    </p>
  )
}

export function ContactPage() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', message: '' },
  })

  const onSubmit = (data) => {
    console.info('[ContactPage] submit', data)
    notify.success('Cảm ơn bạn đã liên hệ! Chúng tôi sẽ phản hồi trong 24h.')
    reset()
  }

  return (
    <>
      <PageHero
        id="contact-title"
        eyebrow="Liên hệ"
        title="Kể chúng tôi"
        em="nghe."
        description="Một câu hỏi, một lời góp ý, hay chỉ muốn nói chuyện. Đội ngũ MIND phản hồi trong vòng 24 giờ làm việc."
      />

      <section className="bg-red-50/80 py-10 sm:py-12" aria-labelledby="contact-crisis-title">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="max-w-xl">
            <h2
              id="contact-crisis-title"
              className="text-xl font-semibold leading-snug tracking-[-0.01em] text-red-950 sm:text-2xl"
            >
              Đang trong khủng hoảng? Bạn không đơn độc.
            </h2>
            <p className="mt-2 text-base leading-relaxed text-red-900">
              Gọi ngay một trong các đường dây dưới đây. MIND không thay thế dịch vụ cấp cứu y tế.
            </p>
          </div>
          <ul className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {HOTLINES.map((h) => (
              <li key={h.phone}>
                <a
                  href={`tel:${h.phone.replace(/\s/g, '')}`}
                  className="flex min-h-14 flex-col justify-center rounded-2xl bg-white px-5 py-2 ring-1 ring-red-200 transition-[transform,background-color] duration-150 hover:bg-red-100 active:scale-[0.97]"
                >
                  <span className="text-sm text-red-900">{h.name}</span>
                  <span className="text-xl font-bold tabular-nums tracking-[-0.02em] text-red-800">
                    {h.phone}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white py-24 lg:py-32" aria-label="Gửi tin nhắn">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
          <div className="lg:col-span-7">
            <p className="text-sm font-semibold text-brand-700">Gửi tin nhắn</p>
            <h2 className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 lg:text-4xl">
              Viết cho chúng tôi
            </h2>

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="mt-8 space-y-6 rounded-3xl bg-slate-50 p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_rgba(0,0,0,0.04)] ring-1 ring-slate-900/5 sm:p-8"
              noValidate
            >
              <div className="space-y-2">
                <Label htmlFor="name" required>
                  Họ tên
                </Label>
                <Input
                  id="name"
                  autoComplete="name"
                  aria-invalid={!!errors.name}
                  placeholder="Nguyễn Văn A"
                  required
                  {...register('name')}
                />
                <FieldError error={errors.name} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" required>
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  placeholder="email@example.com"
                  required
                  {...register('email')}
                />
                <FieldError error={errors.email} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="message" required>
                  Bạn muốn nói gì?
                </Label>
                <Textarea
                  id="message"
                  rows={6}
                  aria-invalid={!!errors.message}
                  placeholder="Câu hỏi, góp ý, hoặc bất cứ điều gì bạn muốn chia sẻ..."
                  required
                  {...register('message')}
                />
                <FieldError error={errors.message} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-sm text-slate-600">Chúng tôi phản hồi trong 24 giờ làm việc.</p>
                <Button
                  type="submit"
                  variant="pill"
                  size="lg"
                  disabled={isSubmitting}
                  className="min-h-12"
                >
                  {isSubmitting ? (
                    'Đang gửi...'
                  ) : (
                    <>
                      <Send aria-hidden="true" /> Gửi tin nhắn
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5">
            <p className="text-sm font-semibold text-brand-700">Hoặc liên hệ trực tiếp</p>
            <h2 className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 lg:text-4xl">
              Nhanh hơn
            </h2>
            <ul className="mt-8 space-y-4">
              {CONTACT_INFO.map(({ icon: Icon, title, value, href }) => (
                <li
                  key={title}
                  className="flex items-start gap-4 rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-900/5 transition-colors duration-150 hover:bg-brand-50/50"
                >
                  <Icon className="mt-1 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                  <div>
                    <p className="text-sm text-slate-600">{title}</p>
                    {href ? (
                      <a
                        href={href}
                        className="text-lg font-semibold text-slate-900 transition-colors hover:text-brand-700"
                      >
                        {value}
                      </a>
                    ) : (
                      <p className="text-lg font-semibold text-slate-900">{value}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  )
}
