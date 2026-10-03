import { ArrowRight, BookOpen, Headphones, LayoutTemplate } from 'lucide-react'

import {
  Badge,
  Card,
  CardContent,
  DecorativeBlob,
  SectionHeading,
} from '@/components/ui'

const EXERCISES = [
  { id: 1, title: 'Nhật ký suy nghĩ', type: 'Worksheet', status: 'due', due: '2026-10-10', icon: BookOpen },
  { id: 2, title: 'ABC model — Tuần 1', type: 'Worksheet', status: 'submitted', score: 85, icon: BookOpen },
  { id: 3, title: 'Hít thở 4-7-8', type: 'Audio', status: 'available', icon: Headphones },
  { id: 4, title: 'Grounding 5-4-3-2-1', type: 'Template', status: 'available', icon: LayoutTemplate },
]

/**
 * @file ClientExercisesPage — bài tập CBT với design soul.
 */
export function ClientExercisesPage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Thực hành</h6>
        <h4>Bài tập <em>CBT</em></h4>
        <p>Worksheets, audio hướng dẫn và templates để bạn luyện tập hàng ngày.</p>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2">
        {EXERCISES.map((ex) => {
          const Icon = ex.icon
          return (
            <Card key={ex.id} interactive className="group overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand transition-transform duration-200 group-hover:scale-110">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <Badge variant="brand" className="mb-1">{ex.type}</Badge>
                    <h3 className="text-lg font-bold">{ex.title}</h3>
                    {ex.status === 'submitted' && (
                      <p className="mt-1 text-sm text-[var(--color-muted)]">
                        Điểm: <span className="font-bold text-emerald-600">{ex.score}/100</span>
                      </p>
                    )}
                  </div>
                  <div>
                    {ex.status === 'due' && <Badge variant="warning">Đến hạn {ex.due}</Badge>}
                    {ex.status === 'submitted' && <Badge variant="success">Đã nộp</Badge>}
                    {ex.status === 'available' && <Badge variant="info">Mới</Badge>}
                  </div>
                </div>
                <button
                  type="button"
                  className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 transition-all duration-200 group-hover:gap-2 hover:text-brand-700"
                >
                  Mở bài tập <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
