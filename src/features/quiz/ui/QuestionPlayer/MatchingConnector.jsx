/**
 * @file MatchingConnector — vẽ đường nối giữa thẻ trái và thẻ phải.
 *
 * VÌ SAO CẦN FILE NÀY (UX — "khó nhận biết đã nối cặp nào"):
 * Trước đây 2 cột nằm cách xa nhau, chỉ khác màu nền. Người dùng nhìn không
 * biết nút phải này đang nối với nút trái nào — phải nhớ trong đầu.
 * Nay:
 *   1. Mỗi cặp mang 1 MÀU riêng + SỐ THỨ TỰ (xem matchingColors.js).
 *   2. Vẽ đường nối SVG thật từ mép phải thẻ trái → mép trái thẻ phải.
 *   3. Khi đang chọn 1 thẻ trái, hiện đường nối đứt (dashed) chạy theo con trỏ
 *      để người dùng thấy trước mình đang nối tới đâu.
 *
 * VỀ BẢN CHẤT: vị trí thẻ đo bằng `getBoundingClientRect()` — thuộc loại "external
 * system" (layout engine). Vì vậy ta đo trong `useLayoutEffect` rồi LƯU VÀO
 * STATE, thay vì đọc ref lúc render (React cấm: sẽ không re-render khi layout
 * đổi do resize / web font tải xong).
 */

import { useLayoutEffect, useRef, useState } from 'react'

import { colorForPair } from './matchingColors'

/**
 * Đường cong cubic nối mép phải thẻ trái → mép trái thẻ phải.
 *
 * LƯU Ý: control offset phải nhỏ hơn 1/2 khoảng cách thực tế, nếu không 2
 * control point cắt qua nhau và đường cong bị gộp thành 1 nét vô nghĩa
 * (bug đã gặp khi khe giữa 2 cột chỉ 40px nhưng offset cố định 40px).
 *
 * @param {number} x1 - toạ độ x mép phải thẻ trái
 * @param {number} y1 - toạ độ y giữa thẻ trái
 * @param {number} x2 - toạ độ x mép trái thẻ phải
 * @param {number} y2 - toạ độ y giữa thẻ phải
 * @returns {string} chuỗi path SVG
 */
function path(x1, y1, x2, y2) {
  const span = Math.max(x2 - x1, 0)
  const dx = Math.min(40, span * 0.45) + 8
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
}

/**
 * @typedef {object} Link
 * @property {string} leftKey
 * @property {string|null} rightKey
 * @property {number} colorIndex
 * @property {'linked'|'waiting'} state
 */

/**
 * Vẽ đường nối cho MatchingPlayer.
 *
 * @param {object} props
 * @param {React.RefObject<HTMLElement>} props.containerRef - ref của wrapper chứa 2 cột
 * @param {React.RefObject<Record<string, HTMLElement>>} props.nodeRefsRef - ref giữ map key → element
 * @param {Link[]} props.links
 * @param {boolean} [props.showPreview] - có vẽ đường chờ tới con trỏ không
 */
export function MatchingConnector({ containerRef, nodeRefsRef, links, showPreview }) {
  /** @type {[Record<string, {left:number,right:number,top:number,midY:number}>, Function]} */
  const [points, setPoints] = useState({})
  const [preview, setPreview] = useState(null) // { fromKey, x, y }

  // Đo 1 lần cho toàn bộ key, rồi lưu vào state.
  const measure = () => {
    const container = containerRef.current
    const nodes = nodeRefsRef.current
    if (!container) return
    const cRect = container.getBoundingClientRect()
    const next = {}
    for (const [key, el] of Object.entries(nodes || {})) {
      if (!el) continue
      const r = el.getBoundingClientRect()
      next[key] = {
        left: r.left - cRect.left,
        right: r.right - cRect.left,
        top: r.top - cRect.top,
        midY: r.top + r.height / 2 - cRect.top,
      }
    }
    setPoints(next)
  }

  // Đo sau mỗi lần links đổi. `useLayoutEffect` chạy SAU khi con trỏ gắn
  // vào DOM nên đọc được nodeRefs đầy đủ.
  useLayoutEffect(() => {
    measure()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, nodeRefsRef, links])

  // Ref callback của các thẻ chạy SAU effect của cha trong cùng 1 commit,
  // nên `measure()` ở trên có thể thấy map rỗng ở lần render đầu. Vòng rAF
  // này đảm bảo đo lại sau khi mọi ref đã gắn xong.
  const measuredCountRef = useRef(0)
  useLayoutEffect(() => {
    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      measure()
      measuredCountRef.current = Object.keys(nodeRefsRef.current || {}).length
      raf2 = requestAnimationFrame(measure)
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, nodeRefsRef])

  // Đo lại khi cửa sổ resize hoặc web font tải xong (đổi chiều cao thẻ).
  useLayoutEffect(() => {
    const onResize = () => measure()
    window.addEventListener('resize', onResize)
    document.fonts?.ready.then(onResize).catch(() => {})
    return () => window.removeEventListener('resize', onResize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, nodeRefsRef])

  const waitingLeftKey = links.find((l) => l.state === 'waiting')?.leftKey ?? null

  // Theo dõi con trỏ để vẽ đường "chờ".
  //
  // BUG ĐÃ SỬA: <svg> có `pointer-events-none` (để không chặn click vào thẻ) nên
  // onMouseMove đặt trên svg KHÔNG BAO GIỜ bắn. Nay gắn listener ở cấp
  // `window` — hoạt động bất kể phần tử nào nằm dưới con trỏ.
  useLayoutEffect(() => {
    if (!showPreview || !waitingLeftKey) return
    const onMove = (e) => {
      const container = containerRef.current
      if (!container) return
      const cRect = container.getBoundingClientRect()
      const p = {
        fromKey: waitingLeftKey,
        x: e.clientX - cRect.left,
        y: e.clientY - cRect.top,
      }
      setPreview(p)
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [showPreview, waitingLeftKey, containerRef])

  const leftPts = (key) => points[key] || null
  // Chỉ cần đủ 2 đầu cho TỪNG cặp đã nối — link `waiting` không có rightKey
  // nên không được tính vào điều kiện này (trước đây dùng `links.every` khiến
  // cả danh sách rỗng khi có 1 thẻ đang chờ nối).
  const linkedLines = links.filter((l) => l.state === 'linked')
  const allLinkedMeasured = linkedLines.every(
    (l) => leftPts(l.leftKey) && leftPts(l.rightKey),
  )

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      aria-hidden="true"
    >
      {/* Chấm neo 2 đầu — giúp thấy rõ đường gắn vào thẻ nào. */}
      {allLinkedMeasured &&
        linkedLines.map((l) => {
          const a = leftPts(l.leftKey)
          const b = leftPts(l.rightKey)
          const color = colorForPair(l.colorIndex)
          return (
            <g key={`dots-${l.leftKey}`}>
              <circle cx={a.right} cy={a.midY} r={4} fill={color.stroke} />
              <circle cx={b.left} cy={b.midY} r={4} fill={color.stroke} />
            </g>
          )
        })}

      {/* Đường nối các cặp đã nối */}
      {allLinkedMeasured &&
        linkedLines.map((l) => {
          const a = leftPts(l.leftKey)
          const b = leftPts(l.rightKey)
          const color = colorForPair(l.colorIndex)
          return (
            <path
              key={`line-${l.leftKey}`}
              d={path(a.right, a.midY, b.left, b.midY)}
              fill="none"
              stroke={color.stroke}
              strokeWidth={2.5}
              strokeLinecap="round"
              opacity={0.85}
            />
          )
        })}

      {/* Đường chờ tới con trỏ khi đang chọn 1 thẻ trái chưa nối */}
      {showPreview &&
        preview &&
        links
          .filter((l) => l.state === 'waiting' && l.leftKey === preview.fromKey)
          .map((l) => {
            const a = leftPts(l.leftKey)
            if (!a) return null
            const color = colorForPair(l.colorIndex)
            return (
              <path
                key={`preview-${l.leftKey}`}
                d={path(a.right, a.midY, preview.x, preview.y)}
                fill="none"
                stroke={color.stroke}
                strokeWidth={2.5}
                strokeDasharray="5 5"
                strokeLinecap="round"
                opacity={0.6}
              />
            )
          })}
    </svg>
  )
}
