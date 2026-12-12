import { describe, expect, it } from 'vitest'

import {
  AVATAR_SPEC_PREFIX,
  AVATAR_STYLES,
  DEFAULT_AVATAR_BACKGROUND,
  DEFAULT_AVATAR_STYLE,
  avatarSpecToDataUri,
  buildAvatarSpec,
  isAvatarSpec,
  parseAvatarSpec,
  randomAvatarSpec,
} from './avatarSpec'

describe('parseAvatarSpec', () => {
  it('đọc spec hợp lệ', () => {
    expect(parseAvatarSpec('dicebear:adventurer:linh-01:ede9fe')).toEqual({
      style: 'adventurer',
      seed: 'linh-01',
      background: 'ede9fe',
    })
  })

  it('trả null với URL ảnh thường', () => {
    expect(parseAvatarSpec('https://res.cloudinary.com/demo/x.jpg')).toBeNull()
    expect(parseAvatarSpec('/assets/avatars/t.png')).toBeNull()
  })

  it('trả null với dữ liệu rỗng hoặc sai định dạng', () => {
    expect(parseAvatarSpec(null)).toBeNull()
    expect(parseAvatarSpec('')).toBeNull()
    expect(parseAvatarSpec('dicebear:adventurer:seed')).toBeNull()
    expect(parseAvatarSpec('dicebear:unknown-style:seed:ede9fe')).toBeNull()
    expect(parseAvatarSpec('dicebear:adventurer:seed:xyz')).toBeNull()
    expect(parseAvatarSpec('dicebear:adventurer:   :ede9fe')).toBeNull()
  })

  it('chuẩn hoá màu nền về chữ thường', () => {
    expect(parseAvatarSpec('dicebear:bottts:s1:EDE9FE')?.background).toBe('ede9fe')
  })
})

describe('buildAvatarSpec', () => {
  it('ghép đúng định dạng lưu DB', () => {
    expect(buildAvatarSpec({ style: 'lorelei', seed: 'abc', background: 'dbeafe' })).toBe(
      `${AVATAR_SPEC_PREFIX}lorelei:abc:dbeafe`,
    )
  })

  it('thay dấu ":" trong seed để chuỗi luôn tách được 3 phần', () => {
    const spec = buildAvatarSpec({ style: 'lorelei', seed: 'a:b:c', background: 'dbeafe' })
    expect(spec).toBe('dicebear:lorelei:a-b-c:dbeafe')
    expect(parseAvatarSpec(spec)).toEqual({ style: 'lorelei', seed: 'a-b-c', background: 'dbeafe' })
  })

  it('rơi về mặc định khi kiểu hoặc nền không hợp lệ', () => {
    expect(buildAvatarSpec({ style: 'nope', seed: 'x', background: 'zzz' })).toBe(
      `dicebear:${DEFAULT_AVATAR_STYLE}:x:${DEFAULT_AVATAR_BACKGROUND}`,
    )
  })

  it('seed rỗng rơi về "avatar" để avatar không đổi mỗi lần render', () => {
    expect(buildAvatarSpec({ style: 'personas', seed: '   ', background: 'fce7f3' })).toBe(
      'dicebear:personas:avatar:fce7f3',
    )
  })

  it('seed lưu dạng chuỗi đã tách, giữ dấu cách', () => {
    expect(parseAvatarSpec(buildAvatarSpec({ style: 'bottts', seed: 'Cô Linh', background: 'ccfbf1' }))?.seed).toBe(
      'Cô Linh',
    )
  })
})

describe('randomAvatarSpec', () => {
  it('luôn tạo spec đọc lại được', () => {
    for (let i = 0; i < 20; i++) {
      expect(isAvatarSpec(randomAvatarSpec())).toBe(true)
    }
  })

  it('giữ kiểu và nền được yêu cầu', () => {
    const spec = parseAvatarSpec(
      randomAvatarSpec({ style: 'notionists', background: 'fee2e2' }),
    )
    expect(spec?.style).toBe('notionists')
    expect(spec?.background).toBe('fee2e2')
  })
})

describe('avatarSpecToDataUri', () => {
  it('dựng SVG data URI cho mọi kiểu có trong bộ chọn', () => {
    for (const entry of AVATAR_STYLES) {
      const uri = avatarSpecToDataUri({
        style: entry.id,
        seed: 'seed-1',
        background: 'ede9fe',
      })
      expect(uri.startsWith('data:image/svg+xml')).toBe(true)
    }
  })

  it('trả chuỗi rỗng khi kiểu không có trong bộ chọn', () => {
    expect(avatarSpecToDataUri({ style: 'khong-co', seed: 's', background: 'ede9fe' })).toBe('')
    expect(avatarSpecToDataUri(null)).toBe('')
  })

  it('trả cùng data URI cho cùng spec (nhờ cache)', () => {
    const spec = { style: 'adventurer', seed: 'same', background: 'dbeafe' }
    expect(avatarSpecToDataUri(spec, { size: 64 })).toBe(avatarSpecToDataUri(spec, { size: 64 }))
  })
})

describe('isAvatarSpec', () => {
  it('phân biệt spec và URL ảnh', () => {
    expect(isAvatarSpec('dicebear:bottts:s:ede9fe')).toBe(true)
    expect(isAvatarSpec('https://example.com/a.png')).toBe(false)
  })
})
