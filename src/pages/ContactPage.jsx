import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Mail, MapPin, Phone, Send } from 'lucide-react'

import {
  Alert,
  Button,
  Card,
  CardContent,
  DecorativeBlob,
  Input,
  Label,
  SectionHeading,
  Textarea,
} from '@/components/ui'
import { useToastStore } from '@/app/providers/toastStore'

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
  { icon: Mail, title: 'Email', value: 'support@cbt.vn' },
  { icon: Phone, title: 'Hotline', value: '1900 6868 (24/7)' },
  { icon: MapPin, title: 'Văn phòng', value: 'Hà Nội, Việt Nam' },
]

/**
 * @file ContactPage — Liên hệ với form + hotline cards.
 */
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
      {/* Hero */}
      <section className="cbt-hero">
        <DecorativeBlob color="primary" size="lg" position="top-left" opacity={0.15} />
        <DecorativeBlob color="secondary" size="md" position="bottom-right" opacity={0.15} />
        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Liên hệ <span className="text-eduwell">với chúng tôi</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-[var(--color-muted)]">
            Chúng tôi ở đây để lắng nghe bạn — mọi câu hỏi, mọi phản hồi đều được trân trọng
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-8 lg:col-span-2">
              <Alert variant="crisis">
                <h3 className="font-bold">🆘 Đường dây khẩn cấp</h3>
                <p className="mt-1 text-sm">Nếu bạn đang trong khủng hoảng, hãy gọi ngay:</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {HOTLINES.map((h) => (
                    <li key={h.phone}>
                      <strong className="text-red-900">{h.phone}</strong> — {h.name}
                    </li>
                  ))}
                </ul>
              </Alert>

              <Card className="overflow-hidden">
                <div className="h-1.5 bg-eduwell" />
                <CardContent className="space-y-4 p-6">
                  <h2 className="text-xl font-bold">Gửi tin nhắn cho chúng tôi</h2>
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                    <div className="space-y-2">
                      <Label htmlFor="name">Họ tên</Label>
                      <Input
                        id="name"
                        aria-invalid={!!errors.name}
                        placeholder="Nguyễn Văn A"
                        {...register('name')}
                      />
                      {errors.name && (
                        <p className="text-sm text-red-600" role="alert">
                          {errors.name.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        aria-invalid={!!errors.email}
                        placeholder="email@example.com"
                        {...register('email')}
                      />
                      {errors.email && (
                        <p className="text-sm text-red-600" role="alert">
                          {errors.email.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="message">Nội dung</Label>
                      <Textarea
                        id="message"
                        rows={5}
                        aria-invalid={!!errors.message}
                        placeholder="Chia sẻ với chúng tôi điều bạn đang cần hỗ trợ..."
                        {...register('message')}
                      />
                      {errors.message && (
                        <p className="text-sm text-red-600" role="alert">
                          {errors.message.message}
                        </p>
                      )}
                    </div>
                    <Button type="submit" variant="brand" size="lg" disabled={isSubmitting}>
                      {isSubmitting ? 'Đang gửi...' : (
                        <>
                          <Send className="h-4 w-4" /> Gửi tin nhắn
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              <SectionHeading eyebrow="Thông tin" title="Các kênh liên hệ" />
              <div className="space-y-3">
                {CONTACT_INFO.map((b) => {
                  const Icon = b.icon
                  return (
                    <Card key={b.title} interactive>
                      <CardContent className="flex items-start gap-3 p-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="font-semibold">{b.title}</h4>
                          <p className="text-sm text-[var(--color-muted)]">{b.value}</p>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
