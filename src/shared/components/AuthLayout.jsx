import { Outlet } from 'react-router-dom'

import { Card } from '@/components/ui'
import { TopNav } from './TopNav'

/**
 * @file AuthLayout — public auth pages (/login, /register).
 * Có TopNav + centered card cho form.
 */
export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-surface-2)]">
      <TopNav />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <Outlet />
        </Card>
      </main>
    </div>
  )
}