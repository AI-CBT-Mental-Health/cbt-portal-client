/**
 * @file Tests cho hotline domain layer.
 *
 * Đường dây khẩn cấp là đường dẫn cứu người — sai thứ tự sắp xếp có thể
 * khiến 115 không hiện ra trên 6 thẻ đầu trang khủng hoảng, làm người dùng
 * không gọi được cấp cứu. Mỗi test dưới đây ghim một quy tắc ưu tiên.
 */
import { describe, it, expect } from 'vitest'

import {
  hotlinePriority,
  suggestHotlines,
  toHotlineCard,
} from '@/features/crisis/domain/safetyPlan'

const HOTLINE_115 = {
  id: 'hotline-115',
  name: 'Cấp cứu y tế',
  phone: '115',
  type: 'emergency',
  region: 'Toàn quốc',
  available24h: true,
}
const HOTLINE_111 = {
  id: 'hotline-111',
  name: 'Đường dây khủng hoảng',
  phone: '111',
  type: 'crisis',
  region: 'Toàn quốc',
  available24h: true,
}
const HOTLINE_1900 = {
  id: 'hotline-1900',
  name: 'Tư vấn tâm lý',
  phone: '19001533',
  type: 'crisis',
  region: 'Toàn quốc',
  available24h: true,
}
const HOTLINE_REGION = {
  id: 'hotline-hcm',
  name: 'Bệnh viện Tâm thần TP.HCM',
  phone: '0283',
  type: 'facility',
  region: 'Hồ Chí Minh',
  available24h: false,
}

describe('hotlinePriority', () => {
  it('xếp 115 cấp cứu lên đầu bất kể thứ tự nhập', () => {
    expect(hotlinePriority(HOTLINE_115)).toBeLessThan(hotlinePriority(HOTLINE_111))
    expect(hotlinePriority(HOTLINE_115)).toBeLessThan(hotlinePriority(HOTLINE_1900))
  })

  it('xếp 111 khủng hoảng ngay sau 115', () => {
    expect(hotlinePriority(HOTLINE_111)).toBeLessThan(hotlinePriority(HOTLINE_1900))
  })

  it('nhận diện số cứu người qua trường phone (không chỉ qua id)', () => {
    // Id đổi nhưng số vẫn là 115 → vẫn ưu tiên cấp cứu.
    expect(hotlinePriority({ phone: '115', type: 'crisis' })).toBe(0)
    expect(hotlinePriority({ phone: '111', type: 'crisis' })).toBe(1)
  })

  it('đường dây tư vấn tâm lý (1900 1533) nằm giữa crisis và facility', () => {
    const consultPriority = hotlinePriority(HOTLINE_1900)
    const facilityPriority = hotlinePriority(HOTLINE_REGION)
    expect(consultPriority).toBeLessThan(facilityPriority)
  })
})

describe('suggestHotlines', () => {
  it('luôn đưa 115 cấp cứu vào kết quả nếu có trong danh sách', () => {
    const list = [HOTLINE_REGION, HOTLINE_1900, HOTLINE_111, HOTLINE_115]
    const result = suggestHotlines(list)
    expect(result.map((h) => h.phone)).toContain('115')
  })

  it('giới hạn 3 hotline đầu — đủ cho màn hình crisis banner', () => {
    const result = suggestHotlines([
      HOTLINE_115,
      HOTLINE_111,
      HOTLINE_1900,
      HOTLINE_REGION,
    ])
    expect(result).toHaveLength(3)
  })

  it('trả về 0 khi danh sách rỗng thay vì crash', () => {
    expect(suggestHotlines([])).toEqual([])
  })

  it('không reorder khi truyền `context.location` mà hotline toàn quốc vẫn lọt', () => {
    const result = suggestHotlines([HOTLINE_115, HOTLINE_111, HOTLINE_1900], {
      location: 'Hồ Chí Minh',
    })
    // Region lọc về HCM nhưng hotline toàn quốc (fold về "toan quoc") vẫn lọt.
    expect(result.length).toBeGreaterThanOrEqual(3)
  })
})

describe('toHotlineCard', () => {
  it('chuyển `available24h: true` thành chuỗi "24/7" để UI render', () => {
    const card = toHotlineCard(HOTLINE_115)
    expect(card.availability).toBe('24/7')
  })

  it('fallback sang "Theo giờ" khi không phải 24/7 và BE không gửi availability', () => {
    const card = toHotlineCard({ ...HOTLINE_REGION, availability: undefined })
    expect(card.availability).toBe('Theo giờ')
  })

  it('giữ nguyên các field còn lại (phone, name, type) để UI dùng', () => {
    const card = toHotlineCard(HOTLINE_111)
    expect(card.phone).toBe('111')
    expect(card.name).toBe('Đường dây khủng hoảng')
    expect(card.type).toBe('crisis')
  })

  it('không crash với input null/undefined', () => {
    expect(toHotlineCard(null)).toBeNull()
    expect(toHotlineCard(undefined)).toBeUndefined()
  })
})