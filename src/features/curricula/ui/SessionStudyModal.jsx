/**
 * @file SessionStudyModal — client học một buổi từ giáo trình và tự đánh giá
 * mức nhớ để hệ thống lên lịch ôn lại (FSRS ở BE).
 *
 * Nội dung lấy qua `/study` (BE kiểm tra enrollment). Giáo án là HTML do
 * TipTap tạo, luôn đi qua `sanitizeArticleHtml` (DOMPurify) trước khi render.
 */
import { AlertCircle, Download, Eye, FileText, Loader2, Paperclip, X } from 'lucide-react'
import { useState } from 'react'

import { useSessionStudyContent, useSubmitSessionReview } from '../data/useSessionStudy'
import { describeReview, materialKind, REVIEW_GRADE_OPTIONS } from '../domain/sessionStudy'

import { MaterialViewer } from './MaterialViewer'
import { ReviewBadge } from './ReviewBadge'

import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui'
import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'
import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {string} props.curriculumId
 * @param {{ number: number, title: string } | null} props.session - `null` = đóng
 * @param {object} [props.review] - trạng thái ôn tập hiện tại của buổi
 * @param {() => void} props.onClose
 */
export function SessionStudyModal({ curriculumId, session, review, onClose }) {
  const open = Boolean(session)
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      {open ? (
        <DialogContent hideClose className="flex max-w-4xl flex-col gap-0 overflow-hidden p-0">
          <StudyBody
            key={`${curriculumId}-${session.number}`}
            curriculumId={curriculumId}
            session={session}
            review={review}
            onClose={onClose}
          />
        </DialogContent>
      ) : null}
    </Dialog>
  )
}

function StudyBody({ curriculumId, session, review, onClose }) {
  const { data, isLoading, isError, error } = useSessionStudyContent(curriculumId, session.number)
  const [previewing, setPreviewing] = useState(null)

  return (
    <>
      <header className="flex items-start justify-between gap-3 border-b border-slate-900/[0.06] p-4 sm:p-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-brand-700">Buổi {session.number}</p>
          <DialogTitle className="mt-1 text-lg font-semibold leading-snug tracking-[-0.01em]">
            {session.title}
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs">
            Đọc giáo án, xem tài liệu rồi cho biết bạn nhớ bài đến đâu.
          </DialogDescription>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ReviewBadge review={review} />
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 sm:p-5">
        {isLoading ? (
          <p role="status" className="flex items-center gap-2 text-sm text-slate-600">
            <Loader2
              className="h-4 w-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Đang tải bài học…
          </p>
        ) : isError ? (
          <p
            role="alert"
            className="flex items-center gap-2 rounded bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error?.message || 'Không tải được bài học.'}
          </p>
        ) : previewing ? (
          <section aria-label={`Xem trước ${previewing.name}`} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-sm font-semibold text-slate-900">
                {previewing.name}
              </p>
              <Button variant="outline" size="sm" onClick={() => setPreviewing(null)}>
                Quay lại bài học
              </Button>
            </div>
            <MaterialViewer material={previewing} />
          </section>
        ) : (
          <StudyContent content={data} onPreview={setPreviewing} />
        )}
      </div>

      {!isLoading && !isError ? (
        <ReviewFooter curriculumId={curriculumId} sessionNumber={session.number} />
      ) : null}
    </>
  )
}

function StudyContent({ content, onPreview }) {
  const objectives = content?.objectives || []
  const materials = content?.materials || []
  const lessonHtml = sanitizeArticleHtml(content?.lessonPlan)

  return (
    <>
      {objectives.length > 0 ? (
        <section aria-labelledby="study-objectives">
          <h3 id="study-objectives" className="text-sm font-semibold text-slate-900">
            Mục tiêu phiên điều trị
          </h3>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-700" role="list">
            {objectives.map((o) => (
              <li key={o} className="flex items-start gap-2">
                <span
                  className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brand-600"
                  aria-hidden="true"
                />
                {o}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="study-lesson">
        <h3 id="study-lesson" className="text-sm font-semibold text-slate-900">
          Bài học
        </h3>
        {lessonHtml ? (
          <div className="article-content mt-2" dangerouslySetInnerHTML={{ __html: lessonHtml }} />
        ) : (
          <p className="mt-2 text-sm italic text-slate-500">
            Tham vấn viên chưa soạn giáo án cho buổi này.
          </p>
        )}
      </section>

      {materials.length > 0 ? (
        <section aria-labelledby="study-materials">
          <h3
            id="study-materials"
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"
          >
            <Paperclip className="h-4 w-4" aria-hidden="true" />
            Tài liệu ({materials.length})
          </h3>
          <ul className="mt-2 divide-y divide-slate-900/[0.06] rounded-xl bg-slate-50" role="list">
            {materials.map((m) => (
              <li key={m.publicId || m.url} className="flex items-center gap-3 px-3 py-2.5">
                <FileText className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-sm text-slate-800">{m.name}</span>
                {materialKind(m) !== 'other' ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onPreview(m)}
                    className="h-8 text-xs"
                  >
                    <Eye className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Xem
                    <span className="sr-only"> {m.name}</span>
                  </Button>
                ) : null}
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded p-1.5 text-slate-500 hover:bg-white hover:text-brand-700"
                  aria-label={`Tải xuống ${m.name}`}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}

function ReviewFooter({ curriculumId, sessionNumber }) {
  const submit = useSubmitSessionReview(curriculumId)
  const result = submit.data ? describeReview(submit.data) : null

  return (
    <footer className="space-y-2 border-t border-slate-900/[0.06] bg-slate-50/80 p-4 sm:p-5">
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Bạn nhớ bài này đến đâu?</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {REVIEW_GRADE_OPTIONS.map((g) => (
            <Button
              key={g.value}
              variant="outline"
              disabled={submit.isPending}
              aria-pressed={submit.variables?.grade === g.value && submit.isSuccess}
              onClick={() => submit.mutate({ sessionNumber, grade: g.value })}
              className={cn(
                'h-auto flex-col items-start gap-0.5 px-3 py-2 text-left',
                submit.variables?.grade === g.value &&
                  submit.isSuccess &&
                  'border-brand-600 bg-brand-50',
              )}
            >
              <span className="text-sm font-semibold">{g.label}</span>
              <span className="text-[11px] font-normal text-slate-500">{g.hint}</span>
            </Button>
          ))}
        </div>
      </fieldset>
      <p aria-live="polite" className="min-h-[1.25rem] text-xs">
        {submit.isError ? (
          <span className="text-red-700">{submit.error?.message || 'Không ghi nhận được.'}</span>
        ) : result ? (
          <span className="text-slate-600">Đã ghi nhận. {result.label}.</span>
        ) : null}
      </p>
    </footer>
  )
}
