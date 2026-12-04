import { BookOpen, CheckCircle2, Clock, Layers, UserRound } from 'lucide-react'
import { useId } from 'react'

import { fromCurriculumApi } from '../data/useMyCurricula'
import { withoutBookPages } from '../domain/bookDisplay'
import { specialtyLabel } from '../domain/specialties'

import { CourseFeedback } from './CourseFeedback'

import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'

const SEVERITY_LABELS = {
  minimal: 'Nhẹ tối thiểu',
  mild: 'Nhẹ',
  moderate: 'Trung bình',
  'moderately-severe': 'Trung bình — Nặng',
  severe: 'Nặng',
}

const SECTIONS = [
  ['about', 'Giới thiệu'],
  ['outcomes', 'Kết quả'],
  ['modules', 'Mô-đun'],
  ['recommendations', 'Khuyến nghị'],
  ['testimonials', 'Lời chứng thực'],
]

export function CourseIntroduction({ curriculum: rawCurriculum, sessions: rawSessions, onSelect }) {
  const curriculum = fromCurriculumApi({
    ...rawCurriculum,
    sessions: rawSessions ?? rawCurriculum?.sessions ?? [],
  })
  const sessions = curriculum.sessions || []
  const id = useId().replace(/:/g, '')
  const outcomes = curriculum.outcomes || []
  const totalMinutes = sessions.reduce(
    (sum, session) => sum + (session.durationMin || curriculum.sessionDurationMin || 0),
    0,
  )
  const target = (name) => `${id}-${name}`
  const scrollTo = (event, name) => {
    event.preventDefault()
    const element = document.getElementById(target(name))
    element?.scrollIntoView?.({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
      block: 'start',
    })
    element?.focus({ preventScroll: true })
  }
  return (
    <section aria-label="Giới thiệu chương trình" className="space-y-6">
      <div className="grid divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <BookOpen size={19} className="mb-2 text-brand-700" />
          <strong>{sessions.length || curriculum.sessionCount || 0} buổi điều trị</strong>
          <p className="mt-1 text-sm text-slate-500">Lộ trình theo từng mô-đun</p>
        </div>
        <div className="p-5">
          <Layers size={19} className="mb-2 text-brand-700" />
          <strong>{curriculum.level || 'Chưa xác định cấp độ'}</strong>
          <p className="mt-1 text-sm text-slate-500">Mức độ nội dung chương trình</p>
        </div>
        <div className="p-5">
          <Clock size={19} className="mb-2 text-brand-700" />
          <strong>
            {curriculum.durationLabel ||
              (totalMinutes ? `${totalMinutes} phút nội dung` : 'Chưa có thời lượng')}
          </strong>
          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-500">
            {curriculum.scheduleNote || 'Ôn tập theo nhịp độ của bạn; buổi gặp theo lịch hẹn'}
          </p>
        </div>
      </div>
      <nav
        className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-slate-200 bg-white"
        aria-label="Thông tin chương trình"
      >
        {SECTIONS.map(([name, label]) => (
          <a
            key={name}
            href={`#${target(name)}`}
            onClick={(event) => scrollTo(event, name)}
            className="flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-3 text-sm font-medium text-slate-600 hover:border-brand-700 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-700"
          >
            {label}
          </a>
        ))}
      </nav>
      <div className="space-y-10 text-sm leading-relaxed">
        <section
          id={target('about')}
          tabIndex={-1}
          className="scroll-mt-16 space-y-3"
          aria-label="Về chương trình này"
        >
          <h2 className="text-xl font-semibold">Về chương trình này</h2>
          <h3 className="font-semibold">{curriculum.title}</h3>
          {curriculum.subtitle && (
            <p className="whitespace-pre-wrap text-slate-600">{curriculum.subtitle}</p>
          )}
          <dl className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
            {curriculum.shortTitle && (
              <div>
                <dt className="font-semibold">Tên viết tắt</dt>
                <dd>{curriculum.shortTitle}</dd>
              </div>
            )}
            {curriculum.format && (
              <div>
                <dt className="font-semibold">Hình thức điều trị</dt>
                <dd className="whitespace-pre-wrap">{curriculum.format}</dd>
              </div>
            )}
            {curriculum.sessionDurationMin && (
              <div>
                <dt className="font-semibold">Thời lượng mỗi buổi</dt>
                <dd>{curriculum.sessionDurationMin} phút</dd>
              </div>
            )}
            {(curriculum.minSeverity || curriculum.maxSeverity) && (
              <div>
                <dt className="font-semibold">Mức độ PHQ-9 phù hợp</dt>
                <dd>
                  {SEVERITY_LABELS[curriculum.minSeverity] ||
                    curriculum.minSeverity ||
                    'Chưa xác định'}{' '}
                  đến{' '}
                  {SEVERITY_LABELS[curriculum.maxSeverity] ||
                    curriculum.maxSeverity ||
                    'Chưa xác định'}
                </dd>
              </div>
            )}
          </dl>
          {!!curriculum.populationSuitability?.length && (
            <div className="space-y-2">
              <h3 className="font-semibold">Đối tượng phù hợp</h3>
              <ul className="list-disc space-y-1 pl-5">
                {curriculum.populationSuitability.map((text, index) => (
                  <li key={index}>{text}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="whitespace-pre-wrap text-slate-600">
            {curriculum.summary || 'Người phụ trách chưa bổ sung phần giới thiệu chương trình.'}
          </p>
          <div className="space-y-3 pt-2">
            <h3 className="font-semibold text-slate-900">Kỹ thuật áp dụng</h3>
            {curriculum.techniques?.length ? (
              <ul aria-label="Kỹ thuật áp dụng" className="flex flex-wrap gap-2">
                {curriculum.techniques.map((technique, index) => (
                  <li
                    key={index}
                    className="max-w-full rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-brand-800 [overflow-wrap:anywhere]"
                  >
                    {technique}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500">Người phụ trách chưa bổ sung kỹ thuật áp dụng.</p>
            )}
          </div>
        </section>
        <section
          id={target('outcomes')}
          tabIndex={-1}
          className="scroll-mt-16 space-y-4 border-t border-slate-200 pt-6"
          aria-label="Kết quả mong đợi"
        >
          <h2 className="text-xl font-semibold">Kết quả mong đợi</h2>
          {outcomes.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {outcomes.map((text, index) => (
                <li key={index} className="flex gap-2">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-brand-700" />
                  {text}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-500">Người phụ trách chưa bổ sung kết quả mong đợi.</p>
          )}
        </section>
        <section
          id={target('modules')}
          tabIndex={-1}
          className="scroll-mt-16 space-y-4 border-t border-slate-200 pt-6"
          aria-label="Mô-đun điều trị"
        >
          <h2 className="text-xl font-semibold">Các mô-đun trong lộ trình</h2>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="min-w-0 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {sessions.length ? (
                sessions.map((session) => (
                  <details key={session.number} className="group p-5">
                    <summary className="cursor-pointer space-y-2 font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-brand-700">
                      <span>{session.title.replace(/^Buổi\s+\d+\s*[—–:-]?\s*/i, '')}</span>
                      <span className="block text-xs font-normal text-slate-500">
                        Buổi {session.number} ·{' '}
                        {session.durationMin || curriculum.sessionDurationMin || 50} phút · Chi tiết
                        mô-đun
                      </span>
                    </summary>
                    <div className="mt-4 space-y-4 text-slate-600">
                      <div>
                        <h3 className="mb-2 font-semibold text-slate-900">Mục tiêu buổi</h3>
                        {session.objectives?.length ? (
                          <ul className="list-disc space-y-1 pl-5">
                            {session.objectives.map((text, index) => (
                              <li key={index}>{text}</li>
                            ))}
                          </ul>
                        ) : (
                          <p>Chưa bổ sung mục tiêu cho buổi này.</p>
                        )}
                      </div>
                      <div>
                        <h3 className="mb-2 font-semibold text-slate-900">Hoạt động dự kiến</h3>
                        {session.agenda?.length ? (
                          <ol className="list-decimal space-y-1 pl-5">
                            {session.agenda.map((item, index) => (
                              <li key={index}>
                                {typeof item === 'string' ? item : item.item}
                                {item.minutes ? ` · ${item.minutes} phút` : ''}
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <p>Chưa bổ sung hoạt động.</p>
                        )}
                      </div>
                      {session.lessonPlan && (
                        <div className="space-y-2">
                          <h3 className="font-semibold text-slate-900">
                            Giáo án và hướng dẫn thực hành
                          </h3>
                          <div
                            className="article-content min-w-0 [overflow-wrap:anywhere]"
                            dangerouslySetInnerHTML={{
                              __html: sanitizeArticleHtml(session.lessonPlan),
                            }}
                          />
                        </div>
                      )}
                      <div className="space-y-2">
                        <h3 className="font-semibold text-slate-900">
                          Tài liệu đi kèm ({session.materials?.length || 0})
                        </h3>
                        {!!session.materials?.length && (
                          <ul className="space-y-3">
                            {session.materials.map((material, index) => (
                              <li
                                key={material.id || index}
                                className="min-w-0 rounded-lg border border-slate-200 p-3"
                              >
                                {/^https?:\/\//i.test(material.url || '') ? (
                                  <a
                                    href={material.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-medium text-brand-700 underline [overflow-wrap:anywhere]"
                                  >
                                    {material.name || `Tài liệu ${index + 1}`}
                                  </a>
                                ) : (
                                  <p className="font-medium">
                                    {material.name || `Tài liệu ${index + 1}`}
                                  </p>
                                )}
                                {material.instructions && (
                                  <p className="mt-1 whitespace-pre-wrap">
                                    {material.instructions}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      {onSelect && (
                        <button
                          type="button"
                          className="font-semibold text-brand-700 underline"
                          onClick={() => onSelect(session.number)}
                        >
                          Mở buổi {session.number}
                        </button>
                      )}
                    </div>
                  </details>
                ))
              ) : (
                <p className="p-5 text-slate-500">Chưa có mô-đun.</p>
              )}
            </div>
            <aside
              aria-label="Người phụ trách chương trình"
              className="space-y-3 border-l border-slate-200 pl-5"
            >
              <UserRound size={28} className="text-brand-700" />
              <h3 className="font-semibold">Người phụ trách chương trình</h3>
              <p className="font-medium">
                {curriculum.facilitatorName || 'Chưa bổ sung thông tin người phụ trách'}
              </p>
              {curriculum.facilitatorBio && (
                <p className="whitespace-pre-wrap text-slate-600">{curriculum.facilitatorBio}</p>
              )}
            </aside>
          </div>
        </section>
        <section
          id={target('recommendations')}
          tabIndex={-1}
          className="scroll-mt-16 space-y-3 border-t border-slate-200 pt-6"
          aria-label="Khuyến nghị"
        >
          <h2 className="text-xl font-semibold">Chuẩn bị cho lộ trình</h2>
          <p className="whitespace-pre-wrap text-slate-600">
            {curriculum.recommendations || 'Người phụ trách chưa bổ sung khuyến nghị.'}
          </p>
          {curriculum.scheduleNote && (
            <div className="space-y-2">
              <h3 className="font-semibold">Lịch trình và nhịp độ thực hành</h3>
              <p className="whitespace-pre-wrap text-slate-600">{curriculum.scheduleNote}</p>
            </div>
          )}
          {curriculum.source && (
            <div className="space-y-2">
              <h3 className="font-semibold">Nguồn tham khảo</h3>
              <p className="whitespace-pre-wrap text-slate-600 [overflow-wrap:anywhere]">
                {withoutBookPages(curriculum.source)}
              </p>
            </div>
          )}
          {curriculum.targetSpecialty?.length > 0 && (
            <p>Chuyên môn mục tiêu: {curriculum.targetSpecialty.map(specialtyLabel).join(', ')}.</p>
          )}
        </section>
        <section
          id={target('testimonials')}
          tabIndex={-1}
          className="scroll-mt-16 space-y-3 border-t border-slate-200 pt-6"
          aria-label="Lời chứng thực"
        >
          <h2 className="text-xl font-semibold">Cảm nhận về chương trình</h2>
          {curriculum.id && !curriculum.id.startsWith('sample') ? (
            <CourseFeedback courseId={curriculum.id} />
          ) : (
            <p className="text-slate-500">
              Đánh giá do thân chủ hoàn thành 100% chương trình gửi về người phụ trách.
            </p>
          )}
        </section>
      </div>
    </section>
  )
}
