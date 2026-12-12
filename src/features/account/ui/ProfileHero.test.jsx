import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ProfileHero } from './ProfileHero'

// ProfileHero dùng mutation cập nhật ảnh đại diện nên cần QueryClient context.
const render = (profile) =>
  renderToString(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ProfileHero profile={profile} />
    </QueryClientProvider>,
  ).replace(/<!--.*?-->/g, '')

describe('ProfileHero', () => {
  it('tên là h1, kèm email và chữ cái đầu làm avatar ẩn với trình đọc màn hình', () => {
    const html = render({ fullName: 'Nguyễn An', email: 'an@example.com' })
    expect(html).toMatch(/<h1[^>]*>Nguyễn An<\/h1>/)
    expect(html).toContain('an@example.com')
    expect(html).toMatch(/aria-hidden="true"[^>]*>NA</)
  })

  it('chưa có tên thì hiện "Chưa đặt tên" thay vì để trống', () => {
    expect(render({ fullName: '  ', email: 'x@y.z' })).toContain('Chưa đặt tên')
  })

  it('progressbar phản ánh phần trăm và liệt kê mục còn thiếu', () => {
    const html = render({ fullName: 'An', phone: '0901', email: 'x@y.z' })
    expect(html).toContain('role="progressbar"')
    expect(html).toContain('aria-valuenow="40"')
    expect(html).toContain('Còn thiếu: Tuổi, Giới tính, Nghề nghiệp.')
  })

  it('đủ hồ sơ thì báo đầy đủ và không liệt kê mục thiếu', () => {
    const html = render({
      fullName: 'An',
      phone: '0901',
      age: 30,
      gender: 'male',
      occupation: 'Dev',
    })
    expect(html).toContain('aria-valuenow="100"')
    expect(html).toContain('Hồ sơ của bạn đã đầy đủ.')
    expect(html).not.toContain('Còn thiếu')
  })
})
