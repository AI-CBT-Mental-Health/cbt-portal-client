import { Mail } from 'lucide-react'
import { useState } from 'react'

import { Button, Input } from '@/components/ui'
import { notify } from '@/components/ui/notify'

/**
 * @file NewsletterForm — Form email + submit.
 *
 * Pattern từ 2026 best practices: minimal friction + clear feedback.
 *
 * Phản hồi đi qua toast SweetAlert2 (`notify`) thay vì panel success tự dựng.
 * Lỗi email vẫn hiển thị tại chỗ ngay dưới form (validation của field) để user
 * thấy được vì sao form không gửi được.
 */
export function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // idle | submitting | error

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!email || !email.includes('@')) {
      setStatus('error')
      notify.error('Vui lòng nhập email hợp lệ.')
      return
    }
    setStatus('submitting')
    // Simulate API call
    setTimeout(() => {
      notify.success('Đăng ký thành công! Kiểm tra email của bạn nhé.')
      setStatus('idle')
      setEmail('')
    }, 800)
  }

  return (
    <section
      className="relative overflow-hidden py-16"
      aria-label="Đăng ký nhận bản tin"
    >
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[var(--color-border)] bg-white p-8 shadow-sm sm:p-10">
          <Mail className="mx-auto h-10 w-10 text-brand-600" />
          <h3 className="mt-4 text-2xl font-extrabold sm:text-3xl">
            Nhận bài viết mới mỗi tuần
          </h3>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--color-muted)] sm:text-base">
            Kiến thức CBT, mindfulness và self-care từ các chuyên gia. 1 email/tuần, không
            spam, hủy bất kỳ lúc nào.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row"
          >
            <Input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (status === 'error') setStatus('idle')
              }}
              placeholder="email@example.com"
              className="flex-1"
              required
              aria-label="Email của bạn"
              aria-invalid={status === 'error'}
            />
            <Button
              type="submit"
              variant="pill"
              disabled={status === 'submitting'}
              className="text-sm"
            >
              {status === 'submitting' ? 'Đang gửi...' : 'Đăng ký'}
            </Button>
          </form>

          {status === 'error' && (
            <p className="mt-2 text-xs text-red-600">Vui lòng nhập email hợp lệ</p>
          )}

          <p className="mt-3 text-[11px] text-[var(--color-muted)]">
            Bằng việc đăng ký, bạn đồng ý với Chính sách bảo mật của chúng tôi.
          </p>
        </div>
      </div>
    </section>
  )
}
