import { Link } from 'react-router-dom'
import {
  Award,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  Progress,
  SectionHeading,
} from '@/components/ui'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import { calculateCurriculumProgress } from '@/features/treatment/domain/curriculum'

/**
 * @file ClientCurriculumPage — client xem curriculum đang tham gia + progress.
 */
export function ClientCurriculumPage() {
  const { data: curriculaData } = useCurricula()
  const curricula = curriculaData?.curricula || []

  // Mock: client đang tham gia curriculum đầu tiên
  const enrolled = curricula[0]
  const completedSessions = [
    { sessionNumber: 1, status: 'graded' },
    { sessionNumber: 2, status: 'graded' },
    { sessionNumber: 3, status: 'graded' },
  ]

  if (!enrolled) {
    return (
      <div className="space-y-6">
        <SectionHeading
          eyebrow="Curriculum"
          title="Chưa tham gia curriculum"
          description="Sau khi hoàn thành intake, bạn sẽ được gợi ý curriculum phù hợp."
        />
        <Link to="/client/intake">
          <Button variant="brand">Bắt đầu intake</Button>
        </Link>
      </div>
    )
  }

  const progress = calculateCurriculumProgress(enrolled, completedSessions)

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Curriculum</h6>
        <h4>Chương trình <em>trị liệu</em></h4>
        <p>{enrolled.title}</p>
      </div>

      {/* Hero progress card */}
      <Card variant="gradient-border">
        <div className="h-1.5 rounded-t-[var(--radius-card)] bg-eduwell" />
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <Badge variant="info">{enrolled.shortTitle}</Badge>
              <h2 className="mt-2 text-xl font-bold">{enrolled.title}</h2>
              <p className="mt-1 text-sm text-[var(--color-muted)]">{enrolled.summary}</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-black text-brand-700">{progress}%</div>
              <div className="text-xs text-[var(--color-muted)]">Hoàn thành</div>
            </div>
          </div>
          <div className="mt-4">
            <Progress value={progress} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> {enrolled.sessionCount} buổi × {enrolled.sessionDurationMin} phút
            </span>
            <span className="flex items-center gap-1">
              <Award className="h-3 w-3" /> {enrolled.maxSeverity}
            </span>
            <span className="flex items-center gap-1">
              <Target className="h-3 w-3" /> {enrolled.targetSpecialty?.join(', ')}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Sessions list */}
      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Buổi trị liệu" title={`Lộ trình ${enrolled.sessions?.length || enrolled.sessionCount} buổi`} />
          <div className="mt-4 space-y-3">
            {(enrolled.sessions || []).map((s) => {
              const done = completedSessions.find((c) => c.sessionNumber === s.number)
              const status = done ? 'done' : s.number === completedSessions.length + 1 ? 'current' : 'upcoming'
              return (
                <div
                  key={s.number}
                  className={`flex items-start gap-3 rounded-lg border p-3 ${
                    status === 'current' ? 'border-brand-300 bg-brand-50' : ''
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
                    {status === 'done' ? (
                      <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                    ) : status === 'current' ? (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
                        {s.number}
                      </div>
                    ) : (
                      <Circle className="h-6 w-6 text-[var(--color-muted)]" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold">Buổi {s.number}: {s.title}</h3>
                      {status === 'current' && <Badge variant="brand">Hiện tại</Badge>}
                      {status === 'done' && <Badge variant="success">Đã hoàn thành</Badge>}
                    </div>
                    <ul className="mt-2 space-y-1 text-sm text-[var(--color-muted)]">
                      {s.objectives?.map((o, i) => (
                        <li key={i} className="flex items-start gap-1">
                          <span className="text-brand-500">•</span>
                          {o}
                        </li>
                      ))}
                    </ul>
                    {s.homework?.length > 0 && (
                      <div className="mt-2 text-xs text-[var(--color-muted)]">
                        <strong>Homework:</strong> {s.homework.map((h) => h.title).join(', ')}
                      </div>
                    )}
                  </div>
                  {status === 'current' && (
                    <Link to="/client/sessions">
                      <Button variant="brand" size="sm">
                        Vào buổi <TrendingUp className="ml-1 h-3 w-3" />
                      </Button>
                    </Link>
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Techniques */}
      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Kỹ thuật" title="Các kỹ thuật sẽ học" icon={Sparkles} />
          <div className="mt-3 flex flex-wrap gap-2">
            {enrolled.techniques?.map((t) => (
              <Badge key={t} variant="info" className="px-3 py-1.5">
                {t}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}