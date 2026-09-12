import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSessionListQuery } from '@/features/session'

/**
 * Dashboard cho therapist: danh sách phiên đang chờ review.
 * Ở giai đoạn setup, chỉ hiển thị danh sách placeholder.
 */
export default function TherapistDashboardPage() {
  const { data: sessions, isLoading } = useSessionListQuery()

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Dashboard nhà trị liệu</h1>

      {isLoading && <p className="text-sm text-muted-foreground">Đang tải...</p>}

      <div className="grid gap-3">
        {sessions?.map((s) => (
          <Card key={s.id}>
            <CardHeader>
              <CardTitle className="text-base">Phiên {s.id.slice(0, 8)}</CardTitle>
              <CardDescription>
                User: {s.userId} • Trạng thái: {s.status} • {s.messages.length} tin nhắn
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {/* TODO: link tới trang review session */}
              Click vào phiên để xem chi tiết và gợi ý CBT.
            </CardContent>
          </Card>
        ))}

        {sessions?.length === 0 && (
          <Card>
            <CardContent className="py-6 text-center text-muted-foreground">
              Chưa có phiên nào cần review.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
