/**
 * @file Layout shell chính cho các trang role (client/therapist/supervisor/admin).
 *
 * Header tối thiểu (logo + tên user + nút đăng xuất) + iframe render trang
 * HTML tĩnh tương ứng với route con.
 *
 * Auth check: nếu chưa đăng nhập hoặc sai role → redirect về /login.
 */
import { useMemo } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { HtmlRedirect } from './HtmlRedirect'
import { LoadingScreen } from './LoadingScreen'

import { getCurrentUser, logoutMock } from '@/data/mockAuth'
import { ROLE_HOME_PATH, ROLE_LABELS } from '@/shared/constants/roles'


/**
 * Map route con -> file HTML tương ứng trong public/<role>/
 * Route được match bằng prefix: /client/dashboard -> /client/dashboard.html
 */
const ROLE_HTML_PREFIX = {
  client: '/client/',
  therapist: '/therapist/',
  supervisor: '/supervisor/',
  admin: '/admin/',
}

const DEFAULT_HTML = {
  client: '/client/dashboard.html',
  therapist: '/therapist/dashboard.html',
  supervisor: '/supervisor/dashboard.html',
  admin: '/admin/dashboard.html',
}

/**
 * @param {{role: 'client'|'therapist'|'supervisor'|'admin'}} props
 */
export function AppShell({ role }) {
  const navigate = useNavigate()
  const location = useLocation()
  const user = getCurrentUser()

  // Tính htmlPath từ location.pathname + location.search (hook phải chạy trước early-return).
  const htmlPath = useMemo(() => {
    const prefix = ROLE_HTML_PREFIX[role]
    // pathname có thể là "/client" hoặc "/client/dashboard" hoặc "/client/dashboard.html"
    // prefix luôn kết thúc bằng "/" nên dùng startsWith thay vì replace
    let sub
    if (location.pathname === prefix.replace(/\/$/, '')) {
      // "/client" exact match → sub rỗng → default
      sub = ''
    } else if (location.pathname.startsWith(prefix)) {
      sub = location.pathname.slice(prefix.length)
    } else {
      // Không khớp prefix → fallback default
      return { path: DEFAULT_HTML[role], search: location.search || '' }
    }
    if (!sub || sub === '' || sub === '/') {
      return { path: DEFAULT_HTML[role], search: location.search || '' }
    }
    // sub có thể chứa segments: "client-detail" hoặc "client-detail/123"
    // Search riêng từ location.search (vd "?id=123")
    const [pathPart] = sub.split('?')
    const fileName = pathPart.endsWith('.html') ? pathPart : `${pathPart}.html`
    return {
      path: `${prefix}${fileName}`,
      search: location.search || '',
    }
  }, [location.pathname, location.search, role])

  // Auth + role check (sau hooks)
  if (!user) {
    navigate('/login', { replace: true })
    return <LoadingScreen />
  }
  if (user.role !== role) {
    navigate(ROLE_HOME_PATH[user.role] || '/login', { replace: true })
    return <LoadingScreen />
  }

  const iframeSrc = typeof htmlPath === 'string' ? htmlPath : htmlPath.path
  const iframeSearch = typeof htmlPath === 'string' ? '' : htmlPath.search

  const handleLogout = () => {
    logoutMock()
    navigate('/login', { replace: true })
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          height: 56,
          borderBottom: '1px solid #e5e7eb',
          background: '#fff',
          display: 'flex',
          alignItems: 'center',
          padding: '0 1.5rem',
          gap: 16,
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}
      >
        <Link
          to={ROLE_HOME_PATH[role]}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontWeight: 600,
            color: '#111',
            textDecoration: 'none',
          }}
        >
          <span style={{ fontSize: 20 }}>🧠</span>
          <span>CBT Portal</span>
          <span
            style={{
              marginLeft: 8,
              padding: '2px 8px',
              background: '#f3e8ff',
              color: '#7c3aed',
              borderRadius: 12,
              fontSize: 12,
              fontWeight: 500,
            }}
          >
            {ROLE_LABELS[role]}
          </span>
        </Link>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 14, color: '#374151' }}>{user.fullName}</span>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              padding: '6px 14px',
              border: '1px solid #d1d5db',
              borderRadius: 6,
              background: '#fff',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            Đăng xuất
          </button>
        </div>
      </header>

      <div style={{ flex: 1 }}>
        <HtmlRedirect htmlPath={iframeSrc} search={iframeSearch} title={ROLE_LABELS[role]} />
      </div>
    </div>
  )
}
