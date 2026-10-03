import { Card, CardContent } from '@/components/ui'

/**
 * @file SupervisorReportsPage — báo cáo giám sát.
 */
export function SupervisorReportsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Báo cáo giám sát</h1>
      <Card>
        <CardContent className="p-5">
          <h3 className="font-semibold">Báo cáo tuần 1 - 7/10/2026</h3>
          <p className="mt-2 text-sm text-[var(--color-muted)]">Tổng phiên: 32 · Thời lượng TB: 48 phút · Tỷ lệ hoàn thành: 92%</p>
          <div className="mt-4 grid grid-cols-7 gap-1">
            {[60, 80, 45, 70, 90, 55, 30].map((v, i) => (
              <div key={i} className="h-32 rounded-t bg-[var(--gradient-eduwell)]" style={{ height: `${v}px` }} title={`${v}%`} />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-[var(--color-muted)]">
            <span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span>CN</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}