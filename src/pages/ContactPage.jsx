import { zodResolver } from '@hookform/resolvers/zod'
import { Mail, MapPin, Phone, Send } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { useToastStore } from '@/app/providers/toastStore'
import { Button, Input, Label, Textarea } from '@/components/ui'
import {
  EditorialKeyframes,
  EditorialRow,
  EditorialRowList,
} from '@/components/ui/editorial'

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
  { icon: Mail, title: 'Email', value: 'hello@mind.vn' },
  { icon: Phone, title: 'Hotline', value: '1900 6868 · 24/7' },
  { icon: MapPin, title: 'Văn phòng', value: 'Hà Nội, Việt Nam' },
]

export function ContactPage() {
  const push = useToastStore((s) => s.push)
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
    push('success', 'Cảm ơn bạn đã liên hệ! Chúng tôi sẽ phản hồi trong 24h.')
    reset()
  }

  return (
    <>
      <EditorialKeyframes />

      {/* Hero — prose intro, 2-cột title+lead */}
      <section className="border-b border-slate-200">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="ed-rise lg:col-span-7">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              Liên hệ
            </div>
            <h1
              className="mt-4 text-[56px] font-medium leading-[0.95] tracking-[-0.025em] text-slate-900 lg:text-[72px]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Kể chúng tôi
              <br />
              nghe.
            </h1>
          </div>
          <div className="ed-fade lg:col-span-5 lg:pt-12" style={{ animationDelay: '120ms' }}>
            <p
              className="text-[20px] leading-[1.55] text-slate-700"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Một câu hỏi, một lời phàn nàn, hay chỉ muốn nói chuyện — đội ngũ
              MIND phản hồi trong vòng 24 giờ làm việc.
            </p>
          </div>
        </div>
      </section>

      {/* Crisis strip — dark band, ngắt nhịp */}
      <section className="border-b border-slate-900 bg-rose-50">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-rose-700">
                Đang trong khủng hoảng?
              </div>
              <p className="mt-1 text-[15px] text-rose-900">
                Gọi ngay một trong các đường dây dưới đây.
              </p>
            </div>
            <div className="flex flex-wrap gap-6">
              {HOTLINES.map((h) => (
                <a
                  key={h.phone}
                  href={`tel:${h.phone.replace(/\s/g, '')}`}
                  className="group"
                >
                  <div className="text-[11px] uppercase tracking-[0.16em] text-rose-700">
                    {h.name}
                  </div>
                  <div
                    className="text-[28px] font-medium leading-none tracking-[-0.02em] text-rose-900 transition group-hover:text-rose-700"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {h.phone}
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Form + contact info — asymmetric 7/5 */}
      <section className="py-20">
        <div className="mx-auto grid max-w-6xl gap-16 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              Gửi tin nhắn
            </div>
            <h2
              className="mt-2 mb-10 text-[40px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Viết cho chúng tôi.
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8" noValidate>
              <div className="space-y-2">
                <Label
                  htmlFor="name"
                  className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500"
                >
                  Họ tên
                </Label>
                <Input
                  id="name"
                  aria-invalid={!!errors.name}
                  placeholder="Nguyễn Văn A"
                  {...register('name')}
                  className="border-0 border-b border-slate-300 px-0 text-[16px] focus-visible:border-slate-900 focus-visible:ring-0"
                />
                {errors.name && (
                  <p className="text-[12px] text-rose-600" role="alert">
                    {errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="email"
                  className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500"
                >
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  aria-invalid={!!errors.email}
                  placeholder="email@example.com"
                  {...register('email')}
                  className="border-0 border-b border-slate-300 px-0 text-[16px] focus-visible:border-slate-900 focus-visible:ring-0"
                />
                {errors.email && (
                  <p className="text-[12px] text-rose-600" role="alert">
                    {errors.email.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="message"
                  className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500"
                >
                  Bạn muốn nói gì?
                </Label>
                <Textarea
                  id="message"
                  rows={6}
                  aria-invalid={!!errors.message}
                  placeholder="Câu hỏi, góp ý, hoặc bất cứ điều gì bạn muốn chia sẻ..."
                  {...register('message')}
                  className="border border-slate-200 focus-visible:border-slate-900 focus-visible:ring-0"
                />
                {errors.message && (
                  <p className="text-[12px] text-rose-600" role="alert">
                    {errors.message.message}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between pt-2">
                <p className="text-[12px] text-slate-500">
                  Chúng tôi phản hồi trong 24 giờ làm việc.
                </p>
                <Button
                  type="submit"
                  variant="brand"
                  disabled={isSubmitting}
                  className="rounded-none"
                >
                  {isSubmitting ? 'Đang gửi...' : (
                    <>
                      <Send className="h-4 w-4" /> Gửi
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>

          {/* Contact info — 5-col, chỉ list ngắn */}
          <div className="lg:col-span-5">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              Hoặc gọi trực tiếp
            </div>
            <h2
              className="mt-2 mb-10 text-[40px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Nhanh hơn.
            </h2>
            <EditorialRowList stagger={80} increment={60} className="border-t border-slate-200">
              {CONTACT_INFO.map((b) => {
                const Icon = b.icon
                return (
                  <EditorialRow key={b.title} interactive size="lg">
                    <div className="flex items-start gap-4">
                      <Icon className="h-5 w-5 text-slate-700" />
                      <div>
                        <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
                          {b.title}
                        </div>
                        <div
                          className="mt-1 text-[22px] font-medium tracking-[-0.01em] text-slate-900"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          {b.value}
                        </div>
                      </div>
                    </div>
                  </EditorialRow>
                )
              })}
            </EditorialRowList>
          </div>
        </div>
      </section>
    </>
  )
}
