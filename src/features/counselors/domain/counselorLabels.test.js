import { describe, expect, it } from 'vitest'

import {
  formatMaxSeverity,
  formatModalities,
  formatNextAvailable,
  formatSessionFormats,
} from './counselorLabels'

describe('counselorLabels — dịch slug máy đọc sang tiếng Việt cho hồ sơ', () => {
  it('dịch hình thức buổi, giữ đúng nhãn người đọc được', () => {
    expect(formatSessionFormats(['video', 'chat'])).toBe('Video · Nhắn tin')
    expect(formatSessionFormats(['video', 'chat', 'audio'])).toBe('Video · Nhắn tin · Điện thoại')
    expect(formatSessionFormats(['Trực tuyến'])).toBe('Trực tuyến')
    expect(formatSessionFormats([])).toBe('')
    expect(formatSessionFormats(null)).toBe('')
  })

  it('chuẩn hoá chữ hoa chuyên ngành của phương pháp trị liệu', () => {
    expect(formatModalities(['bcbt', 'mindfulness', 'BA'])).toEqual(['bCBT', 'Mindfulness', 'BA'])
    // Giá trị lạ vẫn hiển thị, không bị nuốt.
    expect(formatModalities(['Schema Therapy'])).toEqual(['Schema Therapy'])
    expect(formatModalities(undefined)).toEqual([])
  })

  it('dịch mức độ ca tối đa từ cả gạch ngang, gạch dưới và tiếng Việt', () => {
    expect(formatMaxSeverity('moderate')).toBe('Trung bình')
    expect(formatMaxSeverity('moderately-severe')).toBe('Trung bình – nặng')
    expect(formatMaxSeverity('moderately_severe')).toBe('Trung bình – nặng')
    expect(formatMaxSeverity('Trung bình')).toBe('Trung bình')
    expect(formatMaxSeverity('severe')).toBe('Nặng')
    expect(formatMaxSeverity(null)).toBeNull()
    expect(formatMaxSeverity('không rõ')).toBeNull()
  })

  it('đọc lịch trống ISO thành ngày giờ tiếng Việt thay vì in chuỗi thô', () => {
    const iso = new Date(2026, 10, 4, 15, 30).toISOString()
    expect(formatNextAvailable(iso)).toBe('Thứ Tư, 04/11 · 15:30')

    // Chuỗi cũ đã là người đọc được → giữ nguyên.
    expect(formatNextAvailable('Thứ Hai, 10/11')).toBe('Thứ Hai, 10/11')
    expect(formatNextAvailable(null)).toBeNull()
  })
})
