import { useEffect, useMemo, useState } from 'react'
import { TrendingDown, TrendingUp } from 'lucide-react'

import { useToastStore } from '@/app/providers/toastStore'
import { Button } from '@/components/ui'
import {
  useGad7History,
  usePhq9History,
  useScoreGad7,
  useScorePhq9,
} from '@/features/clinical/data/useClinical'
import { GAD7_OPTIONS, GAD7_QUESTIONS, gad7SeverityFromScore } from '@/features/gad7/domain/questions'
import { PHQ9_OPTIONS, PHQ9_QUESTIONS, phq9SeverityFromScore } from '@/features/phq9/domain/scoring'

/**
 * @file ClientScreeningPage — màn hình sàng lọc lâm sàng của bệnh nhân.
 *
 * Cùng ngôn ngữ thiết kế editorial với ClientIntakePage: split layout
 * (cột trái = ngữ cảnh/số liệu, cột phải = form), typography Georgia
 * cho heading, đường kẻ mỏng thay shadow/card, animation ed-rise.
 *
 * Gồm 3 phần:
 *  1. Lịch sử PHQ-9 + GAD-7 (đọc từ BE)
 *  2. Biểu đồ tiến triển PHQ-9
 *  3. Form làm lại (GAD-7 hoặc PHQ-9)
 */
export function ClientScreeningPage() {
  const push = useToastStore((s) => s.push)
  const { data: phqData } = usePhq9History()
  const { data: gadData } = useGad7History()
  const scoreGad7Mutation = useScoreGad7()
  const scorePhq9Mutation = useScorePhq9()

  const phqHistory = useMemo(() => phqData?.phq9 || [], [phqData])
  const gadHistory = useMemo(() => gadData?.gad7 || [], [gadData])
  const latestPhq = phqHistory[0]
  const latestGad = gadHistory[0]

  return (
    <div className="relative">
      {/* CSS animations — dùng chung bộ keyframe với ClientIntakePage */}
      <style>{`
        @keyframes ed-rise {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ed-fade {
          from { opacity: 0; } to { opacity: 1; }
        }
        @keyframes ed-grow {
          from { transform: scaleX(0); }
          to   { transform: scaleX(1); }
        }
        .ed-rise { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade { animation: ed-fade 0.6s ease-out both; }
        .ed-grow { animation: ed-grow 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) both; transform-origin: left center; }
        .ed-divider { background: linear-gradient(to bottom, transparent 0, rgba(15,23,42,0.08) 12%, rgba(15,23,42,0.08) 88%, transparent 100%); }
      `}</style>

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        {/* ═══ CỘT TRÁI — editorial sidebar ═══ */}
        <aside className="lg:col-span-5">
          <div className="sticky top-8">
            <div className="ed-fade mb-8 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
              <span className="h-px w-6 bg-slate-400" />
              <span>Số 02 · Sàng lọc</span>
            </div>

            <h1
              className="ed-rise text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)', animationDelay: '80ms' }}
            >
              Số đo
              <br />
              <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
                cảm xúc
              </em>{' '}
              của bạn
              <br />
              <span className="text-slate-500">hôm nay.</span>
            </h1>

            <div
              className="ed-fade mt-8 space-y-1 text-sm leading-relaxed text-slate-600"
              style={{ animationDelay: '220ms' }}
            >
              <p>Mỗi hai tuần, hệ thống sẽ ghi lại hai con số:</p>
              <p>trầm cảm (PHQ-9) và lo âu (GAD-7).</p>
              <p>Đường dốc của chúng chính là tiến triển.</p>
            </div>

            {/* Pull-quote cố định cho page này */}
            <blockquote
              className="ed-rise mt-12 border-l-2 border-brand-600/60 pl-5"
              style={{ animationDelay: '340ms' }}
            >
              <p
                className="text-[20px] font-medium leading-snug text-slate-800"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Số liệu không thay thế cảm nhận của bạn — nhưng nó giúp bạn
                nhìn lại đoạn đường mình đã đi.
              </p>
              <footer className="mt-3 text-xs uppercase tracking-[0.16em] text-slate-400">
                — Sàng lọc định kỳ
              </footer>
            </blockquote>

            {/* Số liệu editorial — không card, chỉ typography */}
            <div className="ed-fade mt-12 space-y-10" style={{ animationDelay: '420ms' }}>
              {latestPhq && (
                <SeverityEditorial
                  eyebrow="Trầm cảm"
                  label="PHQ-9"
                  score={latestPhq.score}
                  max={27}
                  severity={phq9SeverityFromScore(latestPhq.score)}
                />
              )}
              {latestGad && (
                <SeverityEditorial
                  eyebrow="Lo âu"
                  label="GAD-7"
                  score={latestGad.score}
                  max={21}
                  severity={gad7SeverityFromScore(latestGad.score)}
                />
              )}
              {!latestPhq && !latestGad && (
                <div className="border-t border-slate-200 pt-6">
                  <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
                    —
                  </div>
                  <p
                    className="mt-2 text-[20px] font-medium leading-snug text-slate-700"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    Chưa có lần đánh giá nào.
                  </p>
                  <p className="mt-2 text-[13px] text-slate-500">
                    Hoàn thành bài bên phải để lưu kết quả đầu tiên.
                  </p>
                </div>
              )}
            </div>

            <div className="ed-fade mt-12 text-[10px] uppercase tracking-[0.18em] text-slate-400" style={{ animationDelay: '500ms' }}>
              Điểm giảm là tiến triển — không phải thất bại.
            </div>
          </div>
        </aside>

        {/* Vertical divider — chỉ desktop */}
        <div className="hidden lg:col-span-0 lg:block lg:w-px lg:self-stretch ed-divider" aria-hidden="true" />

        {/* ═══ CỘT PHẢI — main content ═══ */}
        <main className="lg:col-span-6">
          {/* 2 score cards — editorial style, không Card wrapper */}
          <section className="ed-rise">
            <div className="mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              <span className="text-slate-900">Một.</span> Tổng quan
            </div>
            <h2
              className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Hai con số
              <em className="italic text-brand-700"> quan trọng nhất</em>.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
              Trầm cảm và lo âu thường đi cùng nhau. Hệ thống theo dõi cả hai để
              bạn và tham vấn viên nhìn được bức tranh toàn cảnh.
            </p>

            <div className="mt-10 grid gap-10 border-t border-slate-200 pt-6 sm:grid-cols-2">
              <ScoreBlock
                label="PHQ-9"
                fullName="Trầm cảm"
                score={latestPhq?.score}
                max={27}
                assessedAt={latestPhq?.assessedAt}
                severity={latestPhq ? phq9SeverityFromScore(latestPhq.score) : null}
                crisis={latestPhq?.crisis}
              />
              <ScoreBlock
                label="GAD-7"
                fullName="Lo âu"
                score={latestGad?.score}
                max={21}
                assessedAt={latestGad?.assessedAt}
                severity={latestGad ? gad7SeverityFromScore(latestGad.score) : null}
              />
            </div>
          </section>

          {/* Trend chart — editorial bar; show cho cả PHQ-9 lẫn GAD-7 nếu đủ history */}
          {(phqHistory.length >= 2 || gadHistory.length >= 2) && (
            <section className="ed-rise mt-16" style={{ animationDelay: '120ms' }}>
              <div className="mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
                <span className="text-slate-900">Hai.</span> Tiến triển
              </div>
              <h2
                className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Đường đi của <em className="italic text-brand-700">bạn</em>.
              </h2>

              {/* Scrollable history viewport — giữ page tổng gọn khi nhiều lần sàng lọc */}
              <div className="ed-scroll mt-8 max-h-[min(420px,calc(100vh-20rem))] overflow-y-auto pr-2">
                {phqHistory.length >= 2 && (
                  <div>
                    <div className="mb-3 flex items-baseline justify-between">
                      <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                        Trầm cảm
                      </span>
                      <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400 tabular-nums">
                        PHQ-9 / 27
                      </span>
                    </div>
                    <TrendBars
                      rows={[...phqHistory].reverse()}
                      max={27}
                      severityFromScore={phq9SeverityFromScore}
                      formatDate={(d) => new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                    />
                  </div>
                )}
                {gadHistory.length >= 2 && (
                  <div className="mt-10">
                    <div className="mb-3 flex items-baseline justify-between">
                      <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                        Lo âu
                      </span>
                      <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400 tabular-nums">
                        GAD-7 / 21
                      </span>
                    </div>
                    <TrendBars
                      rows={[...gadHistory].reverse()}
                      max={21}
                      severityFromScore={gad7SeverityFromScore}
                      formatDate={(d) => new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                    />
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Re-take form */}
          <section className="ed-rise mt-16 border-t border-slate-300 pt-8" style={{ animationDelay: '200ms' }}>
            <div className="mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              <span className="text-slate-900">{phqHistory.length >= 2 ? 'Ba' : 'Hai'}.</span> Đánh giá mới
            </div>
            <h2
              className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Làm lại lần nữa,
              <br />
              <em className="italic text-brand-700">để đo nhịp</em> của bạn.
            </h2>
            <ScreeningForm
              onSubmitGad7={async (answers) => {
                try {
                  const result = await scoreGad7Mutation.mutateAsync({ answers })
                  push('success', `GAD-7: ${result.score}/21 — ${result.severity?.label || ''}`)
                } catch (err) {
                  push('error', err?.message || 'Không lưu được kết quả GAD-7.')
                }
              }}
              onSubmitPhq9={async (answers) => {
                try {
                  const result = await scorePhq9Mutation.mutateAsync({ answers })
                  push('success', `PHQ-9: ${result.score}/27 — ${result.severity?.label || ''}`)
                  if (result.crisis) {
                    push('error', 'Câu 9 cho thấy ý nghĩ tự hại. Hãy liên hệ đường dây 115/111.')
                  }
                } catch (err) {
                  push('error', err?.message || 'Không lưu được kết quả PHQ-9.')
                }
              }}
              isPending={scoreGad7Mutation.isPending || scorePhq9Mutation.isPending}
            />
          </section>
        </main>
      </div>
    </div>
  )
}

/* ───────── Editorial sidebar block (mỗi severity là 1 block typography) ───────── */
function SeverityEditorial({ eyebrow, label, score, max, severity }) {
  return (
    <div className="border-t border-slate-200 pt-4">
      <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
        {eyebrow}
      </div>
      <div className="mt-2 flex items-baseline gap-3">
        <span
          className="text-5xl font-medium leading-none text-slate-900 tabular-nums"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {score}
        </span>
        <span className="text-sm text-slate-400 tabular-nums">/ {max}</span>
        <span className="ml-auto text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
          {label}
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2 text-sm">
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{ backgroundColor: severity?.color }}
        />
        <span className="font-medium text-slate-900">{severity?.label}</span>
        {severity?.description && (
          <span className="text-[12px] text-slate-500">— {severity.description}</span>
        )}
      </div>
    </div>
  )
}

/* ───────── Score block — editorial metric ───────── */
function ScoreBlock({ label, fullName, score, max, assessedAt, severity, crisis }) {
  if (score == null) {
    return (
      <div>
        <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
          {label}
        </div>
        <h3
          className="mt-1 text-[19px] font-medium text-slate-900"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {fullName}
        </h3>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
          Chưa có đánh giá. Làm bài bên dưới để lưu kết quả đầu tiên.
        </p>
      </div>
    )
  }
  return (
    <div>
      <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
        {label}
      </div>
      <h3
        className="mt-1 text-[19px] font-medium text-slate-900"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        {fullName}
      </h3>
      <div className="mt-3 flex items-baseline gap-3">
        <span
          className="text-5xl font-medium leading-none text-slate-900 tabular-nums"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {score}
        </span>
        <span className="text-sm text-slate-400 tabular-nums">/ {max}</span>
        {crisis && (
          <span className="ml-auto rounded-sm border border-rose-300 bg-rose-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-rose-700">
            Crisis
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-2 text-sm">
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{ backgroundColor: severity?.color }}
        />
        <span className="font-medium text-slate-900">{severity?.label}</span>
      </div>
      <p className="mt-1 text-[12px] text-slate-500">{severity?.description}</p>
      {assessedAt && (
        <p className="mt-2 text-[11px] uppercase tracking-[0.14em] text-slate-400">
          {new Date(assessedAt).toLocaleString('vi-VN')}
        </p>
      )}
    </div>
  )
}

/* ───────── Editorial trend chart (reusable cho cả PHQ-9 + GAD-7) ───────── */
function TrendBars({ rows, max, severityFromScore, formatDate }) {
  return (
    <div className="border-y border-slate-200">
      {rows.map((row, i) => {
        const sev = severityFromScore(row.score)
        const prev = i > 0 ? Number(row.score) - Number(rows[i - 1].score) : 0
        const pct = Math.max(2, (row.score / max) * 100)
        return (
          <div
            key={row.id || i}
            className="ed-fade flex items-center gap-4 border-b border-slate-200 py-4 last:border-b-0"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className="w-20 shrink-0 text-[11px] uppercase tracking-[0.14em] text-slate-400 tabular-nums">
              {row.assessedAt ? formatDate(row.assessedAt) : '—'}
            </span>
            <div className="flex-1">
              <div className="mb-1 flex items-baseline justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
                  {sev?.label}
                </span>
                <span
                  className="text-[15px] font-medium tabular-nums text-slate-900"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {row.score}
                  <span className="ml-1 text-xs text-slate-400">/ {max}</span>
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden bg-slate-100">
                <div
                  className="h-full ed-grow"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: sev?.color,
                    animationDelay: `${i * 60 + 200}ms`,
                  }}
                />
              </div>
            </div>
            {i > 0 &&
              (prev < 0 ? (
                <TrendingDown className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              ) : prev > 0 ? (
                <TrendingUp className="h-3.5 w-3.5 shrink-0 text-orange-500" />
              ) : (
                <span className="w-3.5" />
              ))}
            {i === 0 && <span className="w-3.5" />}
          </div>
        )
      })}
    </div>
  )
}

/* ───────── Form làm lại (GAD-7 hoặc PHQ-9) ───────── */
function ScreeningForm({ onSubmitGad7, onSubmitPhq9, isPending }) {
  const [active, setActive] = useState('gad7')
  const [gad7Answers, setGad7Answers] = useState({})
  const [phq9Answers, setPhq9Answers] = useState({})

  const questions = active === 'gad7' ? GAD7_QUESTIONS : PHQ9_QUESTIONS
  const options = active === 'gad7' ? GAD7_OPTIONS : PHQ9_OPTIONS
  const answers = active === 'gad7' ? gad7Answers : phq9Answers
  const setAnswer = (qid, val) => {
    if (active === 'gad7') {
      setGad7Answers((prev) => ({ ...prev, [qid]: val }))
    } else {
      setPhq9Answers((prev) => ({ ...prev, [qid]: val }))
    }
  }

  // Reset answers khi đổi tab để tránh nhầm dữ liệu
  useEffect(() => {
    /* noop — chỉ để ESLint không complain; state đã tách */
  }, [active])

  const total = questions.length
  const answeredCount = Object.keys(answers).length
  const complete = questions.every((q) => answers[q.id] !== undefined)

  return (
    <div className="mt-8">
      {/* Tab switcher — typography, không pill */}
      <div className="sticky top-0 z-10 -mx-1 flex items-baseline gap-6 border-b border-slate-200 bg-white/90 px-1 pb-2 backdrop-blur-sm">
        {[
          { id: 'gad7', label: 'GAD-7', desc: 'Lo âu' },
          { id: 'phq9', label: 'PHQ-9', desc: 'Trầm cảm' },
        ].map((t) => {
          const selected = active === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActive(t.id)}
              className="group relative pb-2 text-left transition"
            >
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-[15px] font-medium transition ${
                    selected ? 'text-slate-900' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {t.label}
                </span>
                <span className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
                  {t.desc}
                </span>
              </div>
              <span
                className={`absolute -bottom-px left-0 h-px transition-all ${
                  selected ? 'w-full bg-slate-900' : 'w-0 bg-slate-900'
                }`}
              />
            </button>
          )
        })}
        <div className="ml-auto pb-2 text-[11px] uppercase tracking-[0.16em] text-slate-400 tabular-nums">
          {String(answeredCount).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </div>
      </div>

      {/* Questions — scrollable viewport, fixed height để không kéo dài toàn trang */}
      <div className="ed-scroll mt-2 max-h-[min(560px,calc(100vh-24rem))] overflow-y-auto pr-2">
        <ol className="mt-2">
          {questions.map((q, idx) => {
            const answered = answers[q.id] !== undefined
            return (
              <li
                key={`${active}-${q.id}`}
                className="ed-rise border-b border-slate-200 py-6 last:border-b-0"
                style={{ animationDelay: `${idx * 30}ms` }}
              >
                <div className="flex items-baseline gap-4">
                  <span
                    className={`text-base font-medium tabular-nums transition ${
                      answered ? 'text-slate-900' : 'text-slate-300'
                    }`}
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <p className="flex-1 text-[16px] leading-relaxed text-slate-900">{q.text}</p>
                  {answered && (
                    <span className="text-[11px] uppercase tracking-[0.14em] text-slate-500">
                      ✓
                    </span>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-1 gap-y-2 pl-10 text-[14px]">
                  <span className="mr-3 text-xs uppercase tracking-[0.16em] text-slate-400">Tần suất</span>
                  {options.map((opt, i) => {
                    const selected = answers[q.id] === opt.value
                    return (
                      <span key={opt.value} className="inline-flex items-center">
                        <button
                          type="button"
                          onClick={() => setAnswer(q.id, opt.value)}
                          className={`relative px-1 py-0.5 transition ${
                            selected ? 'text-slate-900' : 'text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          {selected && (
                            <span
                              className="absolute -bottom-0.5 left-0 right-0 h-px bg-slate-900"
                              aria-hidden="true"
                            />
                          )}
                          {opt.label}
                        </button>
                        {i < options.length - 1 && (
                          <span className="px-2 text-slate-300" aria-hidden="true">·</span>
                        )}
                      </span>
                    )
                  })}
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      {/* Note + submit — typography-driven */}
      <div className="ed-fade mt-8 border-t border-slate-200 pt-6 text-[12px] leading-relaxed text-slate-500">
        Kết quả được gửi lên máy chủ và ghi vào hồ sơ của bạn — tham vấn viên sẽ
        thấy điểm này ở lần đánh giá tiếp theo.
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-6">
        <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400">
          {complete ? 'Đã trả lời đủ' : `Còn ${total - answeredCount} câu`}
        </span>
        <Button
          variant="brand"
          size="lg"
          disabled={!complete || isPending}
          onClick={() => (active === 'gad7' ? onSubmitGad7(gad7Answers) : onSubmitPhq9(phq9Answers))}
        >
          {isPending
            ? 'Đang lưu…'
            : active === 'gad7'
              ? 'Nộp GAD-7'
              : 'Nộp PHQ-9'}
        </Button>
      </div>
    </div>
  )
}
