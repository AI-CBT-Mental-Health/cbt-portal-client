import { Badge, Card, CardContent } from '@/components/ui'

const EXERCISES = [
  { id: 1, title: 'Nhật ký suy nghĩ', type: 'Worksheet', status: 'due', due: '2026-10-10' },
  { id: 2, title: 'ABC model — Tuần 1', type: 'Worksheet', status: 'submitted', score: 85 },
  { id: 3, title: 'Hít thở 4-7-8', type: 'Audio', status: 'available' },
  { id: 4, title: 'Grounding 5-4-3-2-1', type: 'Template', status: 'available' },
]

/**
 * @file ClientExercisesPage — bài tập CBT (worksheets, audio, templates).
 */
export function ClientExercisesPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Bài tập CBT</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {EXERCISES.map((ex) => (
          <Card key={ex.id}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <Badge variant="brand" className="mb-2">{ex.type}</Badge>
                  <h3 className="text-lg font-semibold">{ex.title}</h3>
                </div>
                {ex.status === 'due' && <Badge variant="warning">Đến hạn {ex.due}</Badge>}
                {ex.status === 'submitted' && <Badge variant="success">Đã nộp ({ex.score}đ)</Badge>}
                {ex.status === 'available' && <Badge variant="info">Mới</Badge>}
              </div>
              <div className="mt-4 flex gap-2">
                <button type="button" className="text-sm text-[var(--color-brand-600)] hover:underline">
                  Mở bài tập →
                </button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}