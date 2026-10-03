import { Link } from 'react-router-dom'

import { Button, Card, CardContent } from '@/components/ui'

/**
 * @file NotFoundPage — React 404.
 */
export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-md">
        <CardContent className="space-y-4 p-8 text-center">
          <div className="text-6xl">🧭</div>
          <h1 className="text-3xl font-bold">404</h1>
          <p className="text-[var(--color-muted)]">Trang bạn tìm không tồn tại hoặc đã được di chuyển.</p>
          <Link to="/">
            <Button variant="brand">← Về trang chủ</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}