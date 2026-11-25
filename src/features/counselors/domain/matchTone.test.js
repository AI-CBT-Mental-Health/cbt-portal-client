import { describe, expect, it } from 'vitest'

import { counselorInitials, matchTone } from './matchTone'

describe('matchTone', () => {
  it('trả tone trung tính khi chưa có điểm', () => {
    expect(matchTone(undefined).text).toBe('text-slate-400')
    expect(matchTone(null).text).toBe('text-slate-400')
  })

  it('chia ngưỡng 80 / 60', () => {
    expect(matchTone(80).text).toBe('text-emerald-600')
    expect(matchTone(79).text).toBe('text-cyan-600')
    expect(matchTone(60).text).toBe('text-cyan-600')
    expect(matchTone(59).text).toBe('text-amber-600')
    expect(matchTone(0).text).toBe('text-amber-600')
  })
})

describe('counselorInitials', () => {
  it('lấy chữ cái đầu của hai từ cuối', () => {
    expect(counselorInitials('TS. Nguyễn Văn An')).toBe('VA')
  })

  it('ignores identity codes and punctuation in avatar initials', () => {
    expect(counselorInitials('Cô Linh (@ABC123)')).toBe('CL')
    expect(counselorInitials('Anh Quân (@3AAA300A005B)')).toBe('AQ')
    expect(counselorInitials('  Mai   Anh  ')).toBe('MA')
    expect(counselorInitials('(@ABC123)')).toBe('TV')
  })

  it('fallback TV khi không có tên', () => {
    expect(counselorInitials('')).toBe('TV')
    expect(counselorInitials(undefined)).toBe('TV')
  })
})
