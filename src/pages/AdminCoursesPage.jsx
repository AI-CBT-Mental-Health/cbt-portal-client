import { Badge, Card, CardContent } from '@/components/ui'

/**
 * @file AdminCoursesPage.
 */
export function AdminCoursesPage() {
  const courses = [
    { id: 1, title: 'CBT cho trầm cảm', students: 24, status: 'published' },
    { id: 2, title: 'Quản lý lo âu', students: 18, status: 'draft' },
  ]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Quản lý khóa học</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {courses.map((c) => (
          <Card key={c.id}>
            <CardContent className="p-5">
              <Badge variant="brand" className="mb-2">{c.status}</Badge>
              <h3 className="text-lg font-semibold">{c.title}</h3>
              <p className="text-sm text-[var(--color-muted)]">{c.students} học viên</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}