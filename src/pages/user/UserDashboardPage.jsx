import { BrainCircuit } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSessionListQuery } from '@/features/session'

/**
 * Dashboard cho user: danh sách phiên + nút tạo phiên mới.
 */
export default function UserDashboardPage() {
  const navigate = useNavigate()
  const { data: sessions, isLoading } = useSessionListQuery()

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Phiên của tôi</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate('/match/intake')}>
            <BrainCircuit className="mr-2 h-4 w-4" />
            Bắt đầu ghép cặp
          </Button>
          <Button onClick={() => navigate('/session/new')}>Bắt đầu phiên mới</Button>
        </div>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Đang tải...</p>}

      <div className="grid gap-3">
        {sessions?.length === 0 && (
          <Card>
            <CardContent className="py-6 text-center text-muted-foreground">
              Chưa có phiên nào. Bắt đầu phiên mới để trò chuyện với AI.
            </CardContent>
          </Card>
        )}

        {sessions?.map((s) => (
          <Card
            key={s.id}
            className="cursor-pointer transition hover:bg-accent"
            onClick={() => navigate(`/session/${s.id}`)}
          >
            <CardHeader>
              <CardTitle className="text-base">Phiên {s.id.slice(0, 8)}</CardTitle>
              <CardDescription>
                Trạng thái: {s.status} • {s.messages.length} tin nhắn
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  )
}
