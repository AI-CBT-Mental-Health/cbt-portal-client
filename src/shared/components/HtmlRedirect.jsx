/**
 * @file Iframe render trang HTML tĩnh. Dùng làm "redirect" cho các trang
 * public + các trang role (client/therapist/supervisor/admin) — toàn bộ UI
 * thật nằm trong public/*.html, React chỉ giữ shell.
 *
 * Props:
 *  - htmlPath: đường dẫn tương đối tới file HTML trong public/
 *             (vd: '/home.html', '/client/dashboard.html')
 *  - search:   querystring tuỳ chọn (vd: '?id=123')
 *  - title:    document.title override
 */
import { useEffect, useRef } from 'react'

export function HtmlRedirect({ htmlPath, search = '', title }) {
  const iframeRef = useRef(null)

  useEffect(() => {
    if (title) document.title = title
  }, [title])

  const src = `${htmlPath}${search}`
  return (
    <iframe
      ref={iframeRef}
      src={src}
      title={title || htmlPath}
      style={{
        width: '100%',
        height: '100vh',
        minHeight: 'calc(100vh - 60px)',
        border: 'none',
        display: 'block',
      }}
    />
  )
}
