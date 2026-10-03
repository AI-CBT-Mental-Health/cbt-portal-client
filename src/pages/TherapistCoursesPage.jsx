import { Badge, Card, CardContent } from '@/components/ui'

/**
 * @file TherapistCoursesPage — courses list.
 */
export function TherapistCoursesPage() {
  const courses = [
    { id: 1, title: 'CBT cho trầm cảm', students: 24, status: 'active' },
    { id: 2, title: 'Quản lý lo âu', students: 18, status: 'active' },
  ]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Khóa học của tôi</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {courses.map((c) => (
          <Card key={c.id}>
            <CardContent className="p-5">
              <Badge variant="success" className="mb-2">{c.status}</Badge>
              <h3 className="text-lg font-semibold">{c.title}</h3>
              <p className="text-sm text-[var(--color-muted)]">{c.students} học viên</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}