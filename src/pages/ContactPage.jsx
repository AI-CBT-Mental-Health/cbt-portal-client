import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

import { Alert, Button, Card, CardContent, Input, Label, Textarea } from '@/components/ui'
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

/**
 * @file ContactPage — Phase 2. Replaces public/contact.html.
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
    // Mock: chỉ toast success (BE sẽ handle thực sự ở Phase 7)
    console.info('[ContactPage] submit', data)
    push('success', 'Cảm ơn bạn đã liên hệ! Chúng tôi sẽ phản hồi trong 24h.')
    reset()
  }

  return (
    <>
      <section className="bg-gradient-to-br from-[var(--color-brand-50)] to-white py-12">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold">Liên hệ</h1>
          <p className="mt-2 text-lg text-[var(--color-muted)]">Chúng tôi ở đây để lắng nghe bạn</p>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-8">
              <Alert variant="error">
                <h3 className="font-semibold">🆘 Đường dây khẩn cấp</h3>
                <p className="mt-1 text-sm">Nếu bạn đang trong khủng hoảng, hãy gọi ngay:</p>
                <ul className="mt-2 space-y-1 text-sm">
                  <li><strong>111</strong> — Tổng đài quốc gia bảo vệ trẻ em</li>
                  <li><strong>115</strong> — Cấp cứu y tế</li>
                  <li><strong>1900 6868</strong> — Đường dây tư vấn tâm lý</li>
                </ul>
              </Alert>

              <Card>
                <CardContent className="space-y-4 p-6">
                  <h2 className="text-xl font-semibold">Gửi tin nhắn</h2>
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                    <div className="space-y-2">
                      <Label htmlFor="name">Họ tên</Label>
                      <Input id="name" aria-invalid={!!errors.name} {...register('name')} />
                      {errors.name && <p className="text-sm text-red-600" role="alert">{errors.name.message}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" type="email" aria-invalid={!!errors.email} {...register('email')} />
                      {errors.email && <p className="text-sm text-red-600" role="alert">{errors.email.message}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="message">Nội dung</Label>
                      <Textarea id="message" rows={5} aria-invalid={!!errors.message} {...register('message')} />
                      {errors.message && <p className="text-sm text-red-600" role="alert">{errors.message.message}</p>}
                    </div>
                    <Button type="submit" variant="brand" disabled={isSubmitting}>
                      {isSubmitting ? 'Đang gửi...' : 'Gửi'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              {[
                { icon: '✉️', title: 'Email', value: 'support@cbt.vn' },
                { icon: '📞', title: 'Hotline', value: '1900 6868 (24/7)' },
                { icon: '📍', title: 'Văn phòng', value: 'Hà Nội, Việt Nam' },
              ].map((b) => (
                <div key={b.title} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm">
                  <div className="text-2xl">{b.icon}</div>
                  <h4 className="mt-2 font-semibold">{b.title}</h4>
                  <p className="text-sm text-[var(--color-muted)]">{b.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}