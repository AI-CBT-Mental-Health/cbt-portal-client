import { Link, Outlet } from 'react-router-dom'

import { TopNav } from './TopNav'

/**
 * @file PublicLayout — wrapper cho marketing pages (/, /about, /contact, ...).
 * Cung cấp TopNav + footer + outlet cho route con.
 */
export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)] py-8">
        <div className="mx-auto max-w-7xl px-4 text-center text-sm text-[var(--color-muted)] sm:px-6 lg:px-8">
          <p>© 2026 CBT Portal — Hỗ trợ sức khỏe tinh thần cho người Việt</p>
          <p className="mt-2">
            Khủng hoảng? Gọi{' '}
            <Link to="/contact" className="text-[var(--color-brand-600)] underline">
              đường dây khẩn cấp
            </Link>
          </p>
        </div>
      </footer>
    </div>
  )
}