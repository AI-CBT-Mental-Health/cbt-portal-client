import { useEffect, useState } from 'react'

import {
  MAX_TABLE_COLUMN_WIDTH,
  MAX_TABLE_ROW_HEIGHT,
  MIN_TABLE_COLUMN_WIDTH,
  MIN_TABLE_ROW_HEIGHT,
} from '../domain/worksheetStructure'

const clamp = (value, min, max) => Math.min(max, Math.max(min, Math.round(value)))

/**
 * @file Tay nắm đổi kích thước cột/dòng — "kéo mép cột" của Excel.
 *
 * Tay nắm là một phần tử nhỏ nằm ở mép phải ô tiêu đề cột hoặc mép dưới ô đầu
 * dòng. Trong lúc kéo, component **chỉ báo giá trị nháp** (`onPreview`) để
 * bảng co giãn mượt mà không phải ghi snapshot ở mỗi pixel; thả chuột mới ghi
 * kích thước thật (`onCommit`) — một bước duy nhất trong lịch sử sửa.
 *
 * Bàn phím: mũi tên trái/phải (cột) và lên/xuống (dòng) đổi 16px mỗi lần, nên
 * người không dùng chuột vẫn chỉnh được kích thước.
 *
 * @param {object} props
 * @param {'vertical'|'horizontal'} props.orientation
 * @param {string} props.label — nhãn truy cập, VD "Độ rộng cột 2 của Bảng…"
 * @param {number|undefined} props.value — kích thước hiện tại (px)
 * @param {(size: number) => void} props.onPreview — nháp trong lúc kéo
 * @param {(size: number) => void} props.onCommit — kích thước cuối cùng
 */
export function TableResizeHandle({ orientation, label, value, onPreview, onCommit }) {
  const vertical = orientation === 'vertical'
  const min = vertical ? MIN_TABLE_COLUMN_WIDTH : MIN_TABLE_ROW_HEIGHT
  const max = vertical ? MAX_TABLE_COLUMN_WIDTH : MAX_TABLE_ROW_HEIGHT
  const [live, setLive] = useState(null)

  useEffect(() => {
    if (live == null) return undefined
    // Kéo rê ra ngoài bảng vẫn phải kết thúc ở đúng một lần thả chuột.
    const stop = () => setLive(null)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [live])

  const measure = (event) =>
    value ??
    event.currentTarget.closest(vertical ? 'th' : 'tr')?.[
      vertical ? 'offsetWidth' : 'offsetHeight'
    ] ??
    (vertical ? 160 : 48)

  const startDrag = (event) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const start = measure(event)
    const origin = vertical ? event.clientX : event.clientY
    const handle = event.currentTarget
    const move = (moveEvent) => {
      const size = clamp(
        start + (vertical ? moveEvent.clientX : moveEvent.clientY) - origin,
        min,
        max,
      )
      setLive(size)
      onPreview?.(size)
    }
    const finish = (upEvent) => {
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', finish)
      const size = clamp(start + (vertical ? upEvent.clientX : upEvent.clientY) - origin, min, max)
      setLive(null)
      onCommit?.(size)
    }
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', finish)
  }

  const stepBy = (delta) => {
    const current = typeof live === 'number' ? live : (value ?? 160)
    onCommit?.(clamp(current + delta, min, max))
  }

  return (
    <button
      type="button"
      aria-label={label}
      title={vertical ? 'Kéo để đặt độ rộng cột' : 'Kéo để đặt chiều cao dòng'}
      className={[
        'group absolute z-10 flex touch-none items-center justify-center border-0 bg-transparent p-0',
        vertical
          ? 'inset-y-0 -right-1 w-2 cursor-col-resize'
          : 'inset-x-0 -bottom-1 h-2 cursor-row-resize',
      ].join(' ')}
      onPointerDown={startDrag}
      onKeyDown={(event) => {
        const keys = vertical
          ? { grow: 'ArrowRight', shrink: 'ArrowLeft' }
          : { grow: 'ArrowDown', shrink: 'ArrowUp' }
        if (event.key === keys.grow) {
          event.preventDefault()
          stepBy(16)
        } else if (event.key === keys.shrink) {
          event.preventDefault()
          stepBy(-16)
        }
      }}
    >
      <span
        aria-hidden="true"
        className={[
          'rounded-sm bg-brand-600/0 transition-colors group-hover:bg-brand-600/40 group-focus-visible:bg-brand-600/50',
          vertical ? 'h-6 w-[3px]' : 'h-[3px] w-6',
        ].join(' ')}
      />
    </button>
  )
}
