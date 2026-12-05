import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

/**
 * Regression: khung hội thoại trong phòng phiên phải đủ cao để đọc.
 *
 * Vấn đề (đo thật trên viewport 1048×794):
 *   `.care-main` = 717px nhưng `scrollHeight` = 1699px → trang cuộn.
 *   `.course-workspace` cao 1699px (block, cao theo nội dung).
 *   `.course-study-layout` có `align-items: start` → cột nội dung bám chiều
 *   cao nội dung, không phải chiều cao khung nhìn.
 *   ⇒ `.course-study-content` = 1001px, phòng chat chỉ còn 356px,
 *     message-list chỉ 187px. Người dùng phải cuộn trang để đọc tin nhắn.
 *
 * Cách sửa: khi mở tab "Phòng phiên", cột nội dung phải là cột flex cao
 * đầy, và phòng chat có `min-height` thật (không co theo nội dung).
 */
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..')
const css = readFileSync(join(ROOT, 'src', 'care-portal.css'), 'utf8')

/** Lấy khối rule CSS theo selector (bỏ qua comment). */
function rule(selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = css.match(new RegExp(`(^|[},])\\s*${escaped}\\s*\\{([^}]*)\\}`, 'm'))
  return match ? match[2] : null
}

/**
 * Khối rule khớp selector bên trong một @media block.
 *
 * Phải giới hạn tìm kiếm TRONG phạm vi của media block đó, và lấy đúng phần
 * `{...}` ngay sau selector — nếu không sẽ ra kết quả sai (đọc nhầm rule của
 * media block trước đó).
 */
function mediaRule(maxWidth, selector) {
  const mediaRe = new RegExp(`@media\\s*\\(max-width:\\s*${maxWidth}px\\)\\s*\\{`, 'g')
  let match
  while ((match = mediaRe.exec(css)) !== null) {
    const bodyStart = match.index + match[0].length
    // Tìm dấu `}` tương ứng của media block (cân bằng ngoặc).
    let depth = 1
    let i = bodyStart
    while (i < css.length && depth > 0) {
      if (css[i] === '{') depth++
      else if (css[i] === '}') depth--
      i++
    }
    const body = css.slice(bodyStart, i - 1)
    const markerIndex = body.indexOf(selector)
    if (markerIndex < 0) continue
    const braceIndex = body.indexOf('{', markerIndex)
    const end = body.indexOf('}', braceIndex)
    return body.slice(braceIndex + 1, end)
  }
  return null
}

describe('khung hội thoại trong phòng phiên — chiều cao', () => {
  it('phòng phiên có sàn chiều cao tối thiểu, không co theo nội dung', () => {
    const block = rule("[data-testid='session-room-host']")
    expect(block).toBeTruthy()
    expect(block).toMatch(/min-height:\s*\d/)
  })

  it('vùng cuộn tin nhắn có sàn chiều cao tối thiểu riêng', () => {
    const block = rule("[data-testid='chat-thread-region']")
    expect(block).toBeTruthy()
    expect(block).toMatch(/min-height:\s*\d/)
  })

  it('workspace ở chế độ phòng phiên là cột flex cao đầy', () => {
    const block = rule('.course-workspace.is-room-tab')
    expect(block).toBeTruthy()
    expect(block).toMatch(/display:\s*flex/)
    expect(block).toMatch(/flex-direction:\s*column/)
    expect(block).toMatch(/min-height:\s*0/)
  })

  it('không để cột workspace bám chiều cao nội dung khi đang ở phòng phiên', () => {
    // `align-items: start` khiến cột nội dung co lại theo nội dung.
    // Rule override cho chế độ phòng phiên phải trả về `stretch`.
    const block = rule('.course-workspace.is-room-tab .course-study-layout')
    expect(block).toBeTruthy()
    expect(block).toMatch(/align-items:\s*stretch/)
    expect(block).toMatch(/min-height:\s*0/)
    expect(block).toMatch(/flex:\s*1 0 auto/)
  })

  it('vùng chứa bài học cũng phải cao đầy trong chế độ phòng phiên', () => {
    const block = rule('.course-workspace.is-room-tab .course-study-content')
    expect(block).toBeTruthy()
    expect(block).toMatch(/display:\s*flex/)
    expect(block).toMatch(/flex-direction:\s*column/)
    expect(block).toMatch(/min-height:\s*0/)
  })

  it('giữ sàn chiều cao tối thiểu hợp lý trên màn hình nhỏ', () => {
    const roomBlock = mediaRule(767, "[data-testid='session-room-host']")
    expect(roomBlock).toBeTruthy()
    expect(roomBlock).toMatch(/min-height:\s*\d/)

    const regionBlock = mediaRule(767, "[data-testid='chat-thread-region']")
    expect(regionBlock).toBeTruthy()
    expect(regionBlock).toMatch(/min-height:\s*\d/)
  })

  it('sàn chiều cao mobile nhỏ hơn desktop nhưng vẫn đủ đọc', () => {
    const desktop = rule("[data-testid='session-room-host']")
    const mobile = mediaRule(767, "[data-testid='session-room-host']")
    const desktopPx = Number.parseFloat(desktop.match(/min-height:\s*(\d+)/)[1])
    const mobilePx = Number.parseFloat(mobile.match(/min-height:\s*(\d+)/)[1])
    expect(mobilePx).toBeLessThan(desktopPx)
    expect(mobilePx).toBeGreaterThanOrEqual(400)
  })
})
