import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, FileText } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'

export function CourseOutline({
  curriculum,
  sessions,
  progress,
  selectedNumber,
  onSelect,
  onOverview,
  isCompleted,
}) {
  const [expanded, setExpanded] = useState(false)
  return (
    <aside className="course-outline" aria-label="Dàn ý chương trình">
      <div className="course-outline-heading">
        <BookOpen size={22} aria-hidden="true" />
        <p>{curriculum.title}</p>
      </div>
      <div className="course-outline-progress">
        <p>
          {progress}% hoàn thành · {sessions.length} buổi
        </p>
        <Progress value={progress} aria-label="Tiến độ trong dàn ý" />
      </div>
      <Button
        variant="ghost"
        type="button"
        className="course-outline-toggle"
        aria-expanded={expanded}
        aria-controls="course-outline-items"
        onClick={() => setExpanded(!expanded)}
      >
        Dàn ý chương trình <span>{expanded ? 'Thu gọn' : 'Mở danh sách'}</span>
      </Button>
      <nav
        id="course-outline-items"
        className={`course-outline-items ${expanded ? 'is-expanded' : ''}`}
        aria-label="Điều hướng chương trình"
      >
        <Button
          variant="ghost"
          type="button"
          aria-current={selectedNumber === null ? 'page' : undefined}
          onClick={onOverview}
        >
          <BookOpen size={18} aria-hidden="true" />
          <span>Tổng quan chương trình</span>
        </Button>
        {sessions.map((session) => (
          <Button
            variant="ghost"
            key={session.number}
            type="button"
            aria-label={`Chuyển đến buổi ${session.number}`}
            aria-current={selectedNumber === session.number ? 'page' : undefined}
            onClick={() => {
              onSelect(session.number)
              setExpanded(false)
            }}
          >
            {isCompleted(session.number) ? (
              <CheckCircle2 size={18} aria-label="Buổi đã hoàn thành" />
            ) : (
              <FileText size={18} aria-hidden="true" />
            )}
            <span>
              <small>Buổi {session.number}</small>
              <strong>{session.title.replace(/^Buổi\s+\d+\s*[—–:-]?\s*/i, '')}</strong>
              <small>
                {session.durationMin || curriculum.sessionDurationMin || 50} phút ·{' '}
                {(session.agenda || []).length} hoạt động
              </small>
            </span>
          </Button>
        ))}
      </nav>
    </aside>
  )
}

export function CourseLessonNavigation({ sessions, selectedNumber, onSelect, onOverview }) {
  const index = sessions.findIndex((session) => session.number === selectedNumber)
  const previous = sessions[index - 1]
  const next = sessions[index + 1]
  return (
    <nav className="course-lesson-navigation" aria-label="Chuyển buổi trị liệu">
      <Button
        variant="ghost"
        type="button"
        onClick={() => (previous ? onSelect(previous.number) : onOverview())}
      >
        <ChevronLeft size={18} aria-hidden="true" />
        <span>
          <small>{previous ? 'Buổi trước' : 'Quay lại'}</small>
          <strong>{previous?.title || 'Tổng quan chương trình'}</strong>
        </span>
      </Button>
      {next && (
        <Button variant="ghost" type="button" onClick={() => onSelect(next.number)}>
          <span>
            <small>Buổi tiếp theo</small>
            <strong>{next.title}</strong>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </Button>
      )}
    </nav>
  )
}
