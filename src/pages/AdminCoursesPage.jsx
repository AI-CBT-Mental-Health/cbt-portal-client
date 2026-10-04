import {
  BookOpen,
  Clock,
  Layers,
  Sparkles,
  Target,
  Users,
} from 'lucide-react'

import { Badge, Card, CardContent, SectionHeading } from '@/components/ui'
import { useCurricula } from '@/features/curricula/data/useCurricula'

/**
 * @file AdminCoursesPage — 3 sample curricula từ PDF.
 */
export function AdminCoursesPage() {
  const { data } = useCurricula()
  const curricula = data?.curricula || []

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>CMS</h6>
        <h4>Quản lý <em>curriculum</em></h4>
        <p>3 sample treatment outlines từ Provider Guide Appendix B.</p>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {curricula.map((c) => (
          <Card key={c.id} interactive className="overflow-hidden">
            <div className="h-1.5 bg-eduwell" />
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <Badge variant="info">{c.shortTitle || c.title}</Badge>
                <Badge variant="success">Published</Badge>
              </div>
              <h3 className="line-clamp-2 text-lg font-bold leading-tight">{c.title}</h3>
              <p className="line-clamp-3 text-sm text-[var(--color-muted)]">{c.summary}</p>

              <div className="flex flex-wrap gap-1.5">
                {c.targetSpecialty?.slice(0, 3).map((s) => (
                  <Badge key={s} variant="brand" className="text-[10px]">
                    {s}
                  </Badge>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 border-t pt-2 text-xs">
                <div className="flex items-center gap-1">
                  <Layers className="h-3 w-3 text-brand-600" />
                  <span>
                    <strong className="text-brand-700">{c.sessionCount}</strong> buổi
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-brand-600" />
                  <span>
                    <strong className="text-brand-700">{c.sessionDurationMin}</strong>p/buổi
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Target className="h-3 w-3 text-brand-600" />
                  <span>
                    Max: <strong className="text-brand-700">{c.maxSeverity}</strong>
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-1 text-[10px] font-bold uppercase text-[var(--color-muted)]">
                  Techniques
                </p>
                <div className="flex flex-wrap gap-1">
                  {c.techniques?.slice(0, 3).map((t) => (
                    <Badge key={t} variant="info" className="text-[10px]">
                      <Sparkles className="mr-1 inline h-3 w-3" />
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="text-[10px] italic text-[var(--color-muted)]">📖 {c.source}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}