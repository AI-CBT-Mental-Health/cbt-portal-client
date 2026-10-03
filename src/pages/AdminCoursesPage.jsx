import { BookOpen, Users } from 'lucide-react'

import { Badge, Card, CardContent, SectionHeading } from '@/components/ui'

const COURSES = [
  { id: 1, title: 'CBT cho trầm cảm', students: 24, status: 'published' },
  { id: 2, title: 'Quản lý lo âu', students: 18, status: 'draft' },
  { id: 3, title: 'Mindfulness cơ bản', students: 32, status: 'published' },
]

/**
 * @file AdminCoursesPage — courses grid với design soul.
 */
export function AdminCoursesPage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>CMS</h6>
        <h4>Quản lý <em>khóa học</em></h4>
        <p>Danh sách khóa học CBT cho client và TVV.</p>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2">
        {COURSES.map((c) => (
          <Card key={c.id} interactive className="overflow-hidden">
            <div className="h-1.5 bg-eduwell" />
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <Badge
                    variant={c.status === 'published' ? 'success' : 'info'}
                    className="mb-2"
                  >
                    {c.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
                  </Badge>
                  <h3 className="text-lg font-bold">{c.title}</h3>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand">
                  <BookOpen className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 text-sm text-[var(--color-muted)]">
                <Users className="h-4 w-4" /> {c.students} học viên
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
