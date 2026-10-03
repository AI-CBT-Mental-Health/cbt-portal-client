import { ArrowRight, BookOpen, Users } from 'lucide-react'

import { Badge, Card, CardContent, SectionHeading } from '@/components/ui'

const COURSES = [
  { id: 1, title: 'CBT cho trầm cảm', students: 24, status: 'active', progress: 65 },
  { id: 2, title: 'Quản lý lo âu', students: 18, status: 'active', progress: 42 },
  { id: 3, title: 'Mindfulness nâng cao', students: 12, status: 'draft', progress: 0 },
]

/**
 * @file TherapistCoursesPage — courses grid với design soul.
 */
export function TherapistCoursesPage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Đào tạo</h6>
        <h4>Khóa học <em>của tôi</em></h4>
        <p>Quản lý và theo dõi các khóa học bạn đang giảng dạy.</p>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2">
        {COURSES.map((c) => (
          <Card key={c.id} interactive className="group overflow-hidden">
            <div className="h-1.5 bg-eduwell" />
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <Badge variant={c.status === 'active' ? 'success' : 'info'} className="mb-2">
                    {c.status === 'active' ? 'Đang mở' : 'Bản nháp'}
                  </Badge>
                  <h3 className="text-lg font-bold">{c.title}</h3>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand transition-transform duration-200 group-hover:scale-110">
                  <BookOpen className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 text-sm text-[var(--color-muted)]">
                <Users className="h-4 w-4" /> {c.students} học viên
              </div>
              {c.progress > 0 && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--color-muted)]">Tiến độ trung bình</span>
                    <span className="font-bold text-brand-600">{c.progress}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-brand-50">
                    <div
                      className="h-full rounded-full bg-eduwell"
                      style={{ width: `${c.progress}%` }}
                    />
                  </div>
                </div>
              )}
              <button
                type="button"
                className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 transition-all duration-200 group-hover:gap-2 hover:text-brand-700"
              >
                Quản lý khóa học <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
