import { describe, expect, it } from 'vitest'

import { SUPERVISOR_CORE_NAV } from './supervisorNav'

/**
 * Nav của supervisor phải khớp việc từng trang THẬT SỰ làm:
 *  - `/supervisor/queue` là hàng đợi yêu cầu kết nối duy nhất.
 *  - `/supervisor/threads` là triage bảng `alerts`, không phải danh sách
 *    cuộc trò chuyện → nhãn phải là "Cảnh báo".
 *  - Hộp thư chat thật (`/supervisor/chat`) phải có trong nav, nếu không
 *    supervisor chỉ vào được qua nút "Trao đổi" ở trang duyệt.
 *  - `/review` và `/inbox` chỉ là redirect cũ → không lặp lại trong nav.
 */
describe('SUPERVISOR_CORE_NAV', () => {
  const paths = SUPERVISOR_CORE_NAV.map((item) => item.to)

  it('có mục hội thoại giám sát', () => {
    expect(paths).toContain('/supervisor/chat')
  })

  it('chỉ có MỘT mục xử lý yêu cầu kết nối', () => {
    expect(paths).toContain('/supervisor/queue')
    expect(paths).not.toContain('/supervisor/review')
    expect(paths).not.toContain('/supervisor/inbox')
  })

  it('đặt tên trang triage cảnh báo là "Cảnh báo"', () => {
    const threads = SUPERVISOR_CORE_NAV.find((item) => item.to === '/supervisor/threads')
    expect(threads?.label).toBe('Cảnh báo')
  })

  it('mỗi route chỉ xuất hiện một lần', () => {
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('mọi item đều có label và icon', () => {
    for (const item of SUPERVISOR_CORE_NAV) {
      expect(item.label).toBeTruthy()
      expect(item.icon).toBeTruthy()
    }
  })
})
