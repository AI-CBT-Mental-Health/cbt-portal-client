import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  FileCheck,
  HandHeart,
  Heart,
  HeartHandshake,
  Home,
  Lightbulb,
  Lock,
  MessageSquareQuote,
  Moon,
  PartyPopper,
  Shield,
  Smile,
  Sparkles,
  Target,
  Timer,
  TrendingDown,
  Users,
  Wind,
  Zap,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import { Button, Textarea } from '@/components/ui'
import { useScorePhq9 } from '@/features/clinical/data/useClinical'
import { useSubmitIntake } from '@/features/intake/data/useIntake'
import { PHQ9_OPTIONS, PHQ9_QUESTIONS } from '@/features/phq9/domain/scoring'

/**
 * @file ClientIntakePage — 5-step intake wizard với hard-block khi PHQ-9 crisis.
 *
 * Steps:
 * 1. Đồng ý tham gia (informed consent)
 * 2. PHQ-9 screening (9 câu hỏi)
 * 3. Tình trạng bổ sung (intake text + lifestyle)
 * 4. Mục tiêu điều trị (goal setting)
 * 5. Đánh giá suitability (motivation, time, social support)
 *
 * Hard-block: nếu PHQ-9 Q9 ≥ 1 hoặc score ≥ 15 → redirect tới /client/crisis-support
 *
 * Chấm điểm PHQ-9 **gọi server** (`POST /clients/:id/phq9/score`): kết quả phải
 * nằm trong DB để bác sĩ đọc được, không chỉ tồn tại trong RAM của tab. Xem
 * `features/clinical/data/useClinical.js`.
 */
/* ═══ Nhãn + pull-quote theo từng step ═══ */
const STEP_LABELS = [
  'Phần 01 — Mở đầu',
  'Phần 02 — Lắng nghe',
  'Phần 03 — Câu chuyện',
  'Phần 04 — Hướng đi',
  'Phần 05 — Khả năng',
]

const PULL_QUOTES = [
  'Mỗi hành trình dài đều bắt đầu bằng một câu hỏi nhỏ: "Bạn có sẵn sàng không?"',
  'Có những câu trả lời khiến ta dừng lại — đó là lúc ta bắt đầu hiểu mình hơn.',
  'Ngôn từ là cách bạn cho thế giới thấy điều bạn đang mang theo.',
  'Mục tiêu không phải đích đến — đó là la bàn giúp bạn không đi lạc giữa chừng.',
  'Trị liệu không đòi hỏi bạn phải sẵn sàng hoàn hảo — chỉ cần bạn có mặt ở đây.',
]

export function ClientIntakePage() {
  const push = useToastStore((s) => s.push)
  const navigate = useNavigate()
  const scorePhq9Mutation = useScorePhq9()
  const submitIntakeMutation = useSubmitIntake()
  const [step, setStep] = useState(1)
  const [data, setData] = useState({
    consent: false,
    phqAnswers: {},
    intakeText: '',
    lifestyle: { sleep: '', exercise: '', socialSupport: '' },
    goals: { broadGoal: '', operationalGoals: [] },
    suitability: { motivation: 0, timeCommitment: '', socialSupport: 0 },
  })

  const totalSteps = 5

  const updateData = (patch) => setData((d) => ({ ...d, ...patch }))

  const canProceed = () => {
    if (step === 1) return data.consent
    if (step === 2) return PHQ9_QUESTIONS.every((q) => data.phqAnswers[q.id] !== undefined)
    if (step === 3) return data.intakeText.trim().length > 0
    if (step === 4) return data.goals.broadGoal.trim().length > 0
    if (step === 5) return data.suitability.motivation > 0 && data.suitability.timeCommitment
    return false
  }

  /**
   * Bước sau bước 2: gửi PHQ-9 lên server rồi mới quyết định có chặn hay không.
   *
   * Vì sao chặn phải chờ server: hard-block dựa trên **điểm đã lưu**. Chấm ở
   * FE rồi chặn thì bệnh nhân có thể bypass (đổi bước, sửa state) và bác sĩ
   * không thấy bản ghi crisis — mất dấu vết. Ở đây chặn dựa trên response của
   * `POST /phq9/score` nên bản ghi luôn tồn tại trước khi bị chuyển trang.
   *
   * @returns {Promise<{ok: true, result: object}|{ok: false}>}
   */
  const advanceFromPhq9 = async () => {
    try {
      const result = await scorePhq9Mutation.mutateAsync({ answers: data.phqAnswers })
      if (result?.crisis || result?.score >= 15) {
        push('error', 'Phát hiện dấu hiệu khủng hoản. Chuyển sang trang hỗ trợ khẩn cấp.')
        navigate('/client/crisis-support', { state: { phqResult: result, fromIntake: true } })
        return { ok: false }
      }
      return { ok: true, result }
    } catch (err) {
      // Chặn lại thay vì cho qua: nếu không lưu được điểm sàng lọc thì mọi
      // khuyến nghị phía sau đều thiếu căn cứ lâm sàng.
      push('error', err?.message || 'Không lưu được kết quả PHQ-9. Vui lòng thử lại.')
      return { ok: false }
    }
  }

  const next = async () => {
    if (step === 2) {
      const scored = await advanceFromPhq9()
      // Bước 2 (PHQ-9): PHẢI đợi server lưu điểm rồi mới chuyển step.
      // Crisis branch đã tự navigate() sang /client/crisis-support → không cần
      // setStep nữa (component có thể bị unmount). Trường hợp lỗi thì GIỮ
      // nguyên step để user sửa/thử lại, không cho next "lén" qua step 3.
      if (scored?.ok) {
        setStep(3)
      }
      return
    }
    setStep((s) => Math.min(s + 1, totalSteps))
  }

  const prev = () => setStep((s) => Math.max(s - 1, 1))

  const finish = async () => {
    const scored = await advanceFromPhq9()
    if (!scored.ok) return
    const phqResult = scored.result

    // Ghi vào `client_intakes` — nguồn chân lý cho matcher và cho supervisor
    // duyệt bác sĩ. PHẢI thành công trước khi chuyển trang: nếu lưu hỏng mà
    // vẫn qua `/client/counselors`, client sẽ thấy danh sách gợi ý chung chung
    // vì server không có điểm để xếp hạng.
    try {
      await submitIntakeMutation.mutateAsync({
        answers: data.phqAnswers,
        intakeText: data.intakeText,
        broadGoal: data.goals.broadGoal,
        operationalGoals: data.goals.operationalGoals?.join('\n') ?? null,
        lifestyle: [
          data.lifestyle.sleep && `Ngủ: ${data.lifestyle.sleep}`,
          data.lifestyle.exercise && `Vận động: ${data.lifestyle.exercise}`,
          data.lifestyle.socialSupport && `Hỗ trợ xã hội: ${data.lifestyle.socialSupport}`,
        ]
          .filter(Boolean)
          .join('\n') || null,
        suitability: [
          `Động lực: ${data.suitability.motivation}/5`,
          data.suitability.timeCommitment && `Thời gian: ${data.suitability.timeCommitment}`,
          `Hỗ trợ xã hội: ${data.suitability.socialSupport}/5`,
        ]
          .filter(Boolean)
          .join('\n'),
      })
    } catch (err) {
      push('error', err?.message || 'Không lưu được kết quả đánh giá. Vui lòng thử lại.')
      return
    }

    // Chuyên môn + nhóm đối tượng do BE suy ra từ `intakeText` khi gọi
    // `/counselors/match/ranked` — không tự đoán ở FE nữa vì thuật toán này
    // đã có sẵn ở server (`modules/matching/domain/matcher.ts`).
    const intakePayload = {
      phqResult,
      intakeText: data.intakeText,
      goals: data.goals,
      suitability: data.suitability,
    }
    // Cache hiển thị ngay sau khi submit. KHÔNG phải nguồn chân lý: reload
    // trang thì `/intake` trả lại từ DB, nên mất cache không mất dữ liệu.
    try {
      sessionStorage.setItem('cbt-intake-context', JSON.stringify(intakePayload))
    } catch {
      // sessionStorage có thể đầy / bị block — chỉ mất cache hiển thị, không
      // ảnh hưởng dữ liệu đã lưu.
    }
    push('success', 'Hoàn thành đánh giá!')
    navigate('/client/counselors', { state: intakePayload })
  }

  return (
    <div className="relative">
      {/* Ẩn label tiếng Việt cho câu hỏi "Bạn đang ở bước nào" - screen-reader only */}
      <style>{`
        @keyframes ed-rise {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ed-fade {
          from { opacity: 0; } to { opacity: 1; }
        }
        @keyframes ed-breathe {
          0%, 100% { transform: scale(0.92); opacity: 0.55; }
          50%      { transform: scale(1.08); opacity: 1; }
        }
        @keyframes ed-breathe-outer {
          0%, 100% { transform: scale(0.96); opacity: 0.18; }
          50%      { transform: scale(1.18); opacity: 0.04; }
        }
        .ed-rise  { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade  { animation: ed-fade 0.6s ease-out both; }
        .ed-breathe       { animation: ed-breathe 4.5s ease-in-out infinite; transform-origin: 50% 50%; }
        .ed-breathe-outer { animation: ed-breathe-outer 4.5s ease-in-out infinite; transform-origin: 50% 50%; }
        /* editorial rule — đường kẻ dọc giữa 2 cột, chỉ hiện ở desktop */
        .ed-divider { background: linear-gradient(to bottom, transparent 0, rgba(15,23,42,0.08) 12%, rgba(15,23,42,0.08) 88%, transparent 100%); }
      `}</style>

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        {/* ═══ CỘT TRÁI — editorial sidebar ═══ */}
        <aside className="lg:col-span-5">
          <div className="sticky top-8">
            {/* Issue / breadcrumb — kiểu tạp chí */}
            <div className="ed-fade mb-8 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
              <span className="h-px w-6 bg-slate-400" />
              <span>Số 01 · Intake</span>
            </div>

            {/* Câu mở lớn — serif, dùng font hệ thống serif */}
            <h1 className="ed-rise text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
                style={{ fontFamily: 'var(--font-serif)', animationDelay: '80ms' }}>
              Một khởi đầu
              <br />
              <em className="not-italic">
                <span className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
                  nhỏ
                </span>
              </em>{' '}
              cho điều
              <br />
              <span className="text-slate-500">bạn đang</span>
              <span className="text-slate-900"> mang.</span>
            </h1>

            {/* Editorial meta — khoảng cách thở, không icon decoration thừa */}
            <div className="ed-fade mt-8 space-y-1 text-sm leading-relaxed text-slate-600"
                 style={{ animationDelay: '220ms' }}>
              <p>5 phần — khoảng 5 phút.</p>
              <p>Mỗi câu trả lời giúp hệ thống hiểu bạn hơn một chút,</p>
              <p>và tìm được người đồng hành phù hợp.</p>
            </div>

            {/* Pull-quote theo từng step — thay đổi khi step đổi */}
            <blockquote
              key={step}
              className="ed-rise mt-12 border-l-2 border-brand-600/60 pl-5"
              style={{ animationDelay: '340ms' }}
            >
              <p
                className="text-[20px] font-medium leading-snug text-slate-800"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {PULL_QUOTES[step - 1]}
              </p>
              <footer className="mt-3 text-xs uppercase tracking-[0.16em] text-slate-400">
                — {STEP_LABELS[step - 1]}
              </footer>
            </blockquote>

            {/* Step index — kiểu số chương */}
            <div className="ed-fade mt-12 flex items-end gap-4" style={{ animationDelay: '420ms' }}>
              <div
                className="text-[88px] font-medium leading-none text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {String(step).padStart(2, '0')}
              </div>
              <div className="pb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
                <div>trên</div>
                <div>{String(totalSteps).padStart(2, '0')} phần</div>
              </div>
            </div>

            {/* Progress rule — đường kẻ ngang mảnh thay progress bar */}
            <div className="ed-fade mt-6" style={{ animationDelay: '480ms' }}>
              <div className="h-px w-full bg-slate-200">
                <div
                  className="h-px bg-slate-900 transition-all duration-700 ease-out"
                  style={{ width: `${(step / totalSteps) * 100}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-[10px] uppercase tracking-[0.16em] text-slate-400">
                <span>Bắt đầu</span>
                <span>Hoàn thành</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Vertical divider — chỉ desktop */}
        <div className="hidden lg:col-span-0 lg:block lg:w-px lg:self-stretch ed-divider" aria-hidden="true" />

        {/* ═══ CỘT PHẢI — form ═══ */}
        <main className="lg:col-span-6">
          <div key={step} className="ed-rise">
            {step === 1 && (
              <Step1Consent data={data} updateData={updateData} canProceed={canProceed()} onBegin={next} />
            )}
            {step === 2 && <Step2Phq9 data={data} updateData={updateData} />}
            {step === 3 && <Step3IntakeText data={data} updateData={updateData} />}
            {step === 4 && <Step4Goals data={data} updateData={updateData} />}
            {step === 5 && <Step5Suitability data={data} updateData={updateData} />}
          </div>

          {/* Sticky next/prev — typography-driven, không pill nhiều màu */}
          {step !== 1 && (
            <div className="ed-fade mt-12 flex items-center justify-between border-t border-slate-200 pt-6">
              <button
                type="button"
                onClick={prev}
                className="group inline-flex items-baseline gap-2 text-sm text-slate-500 transition hover:text-slate-900"
              >
                <span className="text-lg leading-none transition group-hover:-translate-x-0.5">←</span>
                <span className="uppercase tracking-[0.16em]">Quay lại</span>
              </button>

              {step < totalSteps ? (
                <button
                  type="button"
                  onClick={next}
                  disabled={!canProceed() || scorePhq9Mutation.isPending}
                  className="group inline-flex items-baseline gap-3 text-base font-medium text-slate-900 transition disabled:cursor-not-allowed disabled:opacity-30"
                >
                  {scorePhq9Mutation.isPending ? (
                    <span className="text-sm uppercase tracking-[0.16em] text-slate-500">Đang lưu…</span>
                  ) : (
                    <>
                      <span className="uppercase tracking-[0.16em]">
                        {canProceed() ? 'Tiếp tục' : 'Hoàn thành phần này'}
                      </span>
                      <span className="text-xl leading-none transition group-hover:translate-x-1">→</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finish}
                  disabled={!canProceed() || scorePhq9Mutation.isPending}
                  className="group inline-flex items-baseline gap-3 text-base font-medium text-slate-900 transition disabled:cursor-not-allowed disabled:opacity-30"
                >
                  {scorePhq9Mutation.isPending ? (
                    <span className="text-sm uppercase tracking-[0.16em] text-slate-500">Đang hoàn tất…</span>
                  ) : (
                    <>
                      <span className="uppercase tracking-[0.16em]">Hoàn thành & gặp tham vấn viên</span>
                      <span className="text-xl leading-none transition group-hover:translate-x-1">→</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

function Step1Consent({ data, updateData, canProceed, onBegin }) {
  // 3 "điều khoản" — hiển thị theo kiểu list báo chí, có line number LaTeX
  const terms = [
    {
      n: '01',
      title: 'Bốn đến tám buổi trị liệu.',
      desc: 'Brief CBT qua video hoặc chat ẩn danh, kèm bài tập về nhà mỗi tuần. Không cam kết dài hạn — chỉ đi đến khi bạn thấy đủ.',
    },
    {
      n: '02',
      title: 'Mọi thứ được giữ kín.',
      desc: 'Tuân thủ chuẩn HIPAA. Chỉ bạn và tham vấn viên được chọn đọc được. Không bên thứ ba, không dữ liệu bán ra ngoài.',
    },
    {
      n: '03',
      title: 'Bạn có thể dừng lại bất cứ lúc.',
      desc: 'Hệ thống hỗ trợ tâm lý, không thay thế chẩn đoán y khoa. Bạn có toàn quyền rút lui, không cần giải thích.',
    },
  ]
  return (
    <div>
      {/* Eyebrow */}
      <div className="ed-fade mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
        <span className="text-slate-900">Một.</span> Đồng ý
      </div>

      {/* Section title lớn — serif, kiểu chapter */}
      <h2
        className="ed-rise text-[34px] font-medium leading-[1.1] tracking-[-0.015em] text-slate-900"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        Trước khi ta bắt đầu,
        <br />
        có <em className="italic text-brand-700">ba điều</em> cần bạn biết.
      </h2>

      {/* Terms — list editorial với line-number lớn bên trái */}
      <ol className="mt-12 space-y-10">
        {terms.map((t, i) => (
          <li key={t.n} className="ed-rise flex gap-6" style={{ animationDelay: `${100 + i * 100}ms` }}>
            <span
              className="w-12 shrink-0 text-3xl font-medium leading-none text-slate-300"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {t.n}
            </span>
            <div className="flex-1 border-t border-slate-200 pt-2">
              <h3 className="text-lg font-medium text-slate-900" style={{ fontFamily: 'var(--font-serif)' }}>
                {t.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{t.desc}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* Emergency — kiểu footnote ở chân trang */}
      <div className="ed-fade mt-14 border-t border-slate-200 pt-6" style={{ animationDelay: '500ms' }}>
        <div className="flex items-start gap-3 text-[13px] leading-relaxed text-slate-500">
          <span className="shrink-0 text-base font-medium text-amber-600">*</span>
          <p>
            <em className="not-italic font-medium text-slate-700">Nếu bạn đang trong tình huống khẩn cấp,</em>{' '}
            hãy gọi{' '}
            <a href="tel:115" className="font-medium text-slate-900 underline decoration-slate-400 underline-offset-4 transition hover:decoration-slate-900">
              115
            </a>{' '}
            (cấp cứu y tế) hoặc{' '}
            <a href="tel:111" className="font-medium text-slate-900 underline decoration-slate-400 underline-offset-4 transition hover:decoration-slate-900">
              111
            </a>{' '}
            (bảo vệ trẻ em) ngay lập tức. Hệ thống này không dành cho tình huống nguy hiểm.
          </p>
        </div>
      </div>

      {/* Breath anchor — vòng tròn hít-thở trước khi tiếp tục */}
      <div className="ed-fade mt-12" style={{ animationDelay: '600ms' }}>
        <BreathAnchor ready={canProceed} onClick={onBegin} />
      </div>

      {/* Consent toggle — typography, không checkbox mặc định */}
      <label className="ed-fade mt-6 flex cursor-pointer items-center gap-3 text-[13px] text-slate-500" style={{ animationDelay: '700ms' }}>
        <span
          className={`inline-flex h-5 w-5 items-center justify-center border transition ${
            data.consent ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white'
          }`}
        >
          {data.consent && <Check className="h-3 w-3" strokeWidth={3} />}
        </span>
        <input
          type="checkbox"
          checked={data.consent}
          onChange={(e) => updateData({ consent: e.target.checked })}
          className="sr-only"
        />
        <span>
          Tôi đã đọc và <span className="text-slate-900">đồng ý</span> với ba điều trên.
        </span>
      </label>
    </div>
  )
}

/**
 * Vòng tròn hơi thở — neo trước khi vào intake.
 *
 * Thay vì nút "Bắt đầu" kiểu CTA, vòng tròn SVG tự co-giãn theo nhịp
 * thở 4-7-8. Khi user click, mới vào step 2. Đây là micro-pause: giúp
 * người đang căng thẳng có 1 nhịp để "present" trước khi trả lời câu hỏi
 * nhạy cảm (đặc biệt PHQ-9).
 *
 * Vì sao quan trọng: trị liệu CBT khuyến khích "grounding" trước khi bắt
 * đầu. Một hơi thở có chủ đích là entry ritual — biến form thành hành
 * trình, không phải checklist.
 */
function BreathAnchor({ ready, onClick }) {
  const [phase, setPhase] = useState('in') // in | hold | out
  const rafRef = useRef(0)

  useEffect(() => {
    // Phase lengths: in 4s, hold 7s, out 8s — 19s/cycle.
    // UI chỉ thay text phase, animation dùng CSS @keyframes ed-breathe.
    let mounted = true
    // Copy giá trị ref vào biến local ngay trong effect: cleanup function có
    // thể chạy sau khi ref đã bị gán lại, lúc đó `rafRef.current` không còn
    // là handle của animation đang chạy (react-hooks/exhaustive-deps).
    const rafId = rafRef.current
    const t1 = setTimeout(() => mounted && setPhase('hold'), 4000)
    const t2 = setTimeout(() => mounted && setPhase('out'), 11000)
    const t3 = setTimeout(() => mounted && setPhase('in'), 19000)
    const loop = setInterval(() => {
      if (!mounted) return
      setPhase((p) => (p === 'in' ? 'hold' : p === 'hold' ? 'out' : 'in'))
    }, 19000)
    return () => {
      mounted = false
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
      clearInterval(loop)
      cancelAnimationFrame(rafId)
    }
  }, [])

  const phaseLabel =
    phase === 'in' ? 'Hít vào' : phase === 'hold' ? 'Giữ lại' : 'Thở ra'
  const phaseHint =
    phase === 'in'
      ? 'bốn giây — đầy một hơi'
      : phase === 'hold'
        ? 'bảy giây — không vội'
        : 'tám giây — buông ra'

  return (
    <div className="flex flex-col items-center gap-5 py-6">
      <button
        type="button"
        onClick={onClick}
        disabled={!ready}
        className="group relative flex h-44 w-44 items-center justify-center disabled:cursor-not-allowed"
        aria-label="Bắt đầu — khi bạn sẵn sàng"
      >
        {/* Vòng ngoài — mờ, scale ngược pha */}
        <span
          className="absolute inset-0 rounded-full border border-slate-300/40 ed-breathe-outer"
          aria-hidden="true"
        />
        {/* Vòng trong — focus */}
        <span
          className="absolute inset-6 rounded-full border border-slate-900/15 ed-breathe"
          aria-hidden="true"
        />
        {/* Tâm — điểm neo */}
        <span
          className="relative flex h-24 w-24 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg shadow-slate-300 transition group-enabled:group-hover:scale-105"
        >
          <span className="flex flex-col items-center leading-none">
            <Wind className="h-4 w-4 opacity-60" strokeWidth={1.5} />
            <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.2em] opacity-80">
              {ready ? 'Sẵn sàng' : 'Chưa'}
            </span>
          </span>
        </span>
      </button>

      <div className="text-center">
        <div
          className="text-base font-medium text-slate-900"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {phaseLabel}
        </div>
        <div className="mt-1 text-[12px] text-slate-500">{phaseHint}</div>
      </div>

      <p className="max-w-xs text-center text-[12px] leading-relaxed text-slate-400">
        Một hơi thở trước khi bắt đầu. Chạm vòng tròn khi bạn đã sẵn sàng.
      </p>
    </div>
  )
}

function Step2Phq9({ data, updateData }) {
  const setAnswer = (qid, val) =>
    updateData({ phqAnswers: { ...data.phqAnswers, [qid]: val } })
  const answeredCount = Object.keys(data.phqAnswers).length
  const total = PHQ9_QUESTIONS.length

  return (
    <div>
      {/* Eyebrow */}
      <div className="ed-fade mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
        <span className="text-slate-900">Hai.</span> Lắng nghe
      </div>

      {/* Section title — serif */}
      <h2
        className="ed-rise text-[34px] font-medium leading-[1.1] tracking-[-0.015em] text-slate-900"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        Trong <em className="italic text-brand-700">hai tuần</em> qua,
        <br />
        bạn có bao nhiêu lần…
      </h2>

      <p className="ed-fade mt-4 text-[15px] leading-relaxed text-slate-600" style={{ animationDelay: '160ms' }}>
        Đây là bảng hỏi PHQ-9 — công cụ sàng lọc trầm cảm được sử dụng rộng rãi nhất hiện nay.
        Không có đáp án đúng. Chọn mức <em>gần nhất</em> với trải nghiệm thật của bạn.
      </p>

      {/* Progress — dạng chỉ số editorial, không bar */}
      <div className="ed-fade mt-8 flex items-baseline gap-3 border-b border-slate-200 pb-4" style={{ animationDelay: '220ms' }}>
        <span
          className="text-4xl font-medium leading-none text-slate-900"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {String(answeredCount).padStart(2, '0')}
        </span>
        <span className="text-sm text-slate-500">
          / {String(total).padStart(2, '0')} câu đã trả lời
        </span>
        {answeredCount === total && (
          <span className="ml-auto text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-700">
            ✓ đủ rồi
          </span>
        )}
      </div>

      {/* Questions — numbered list, mỗi câu có rule ngăn */}
      <ol className="mt-2">
        {PHQ9_QUESTIONS.map((q, idx) => {
          const answered = data.phqAnswers[q.id] !== undefined
          return (
            <li
              key={q.id}
              className="ed-rise border-b border-slate-200 py-7 last:border-b-0"
              style={{ animationDelay: `${280 + idx * 40}ms` }}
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
                <p className="flex-1 text-[17px] leading-relaxed text-slate-900">{q.text}</p>
                {answered && (
                  <Check className="h-4 w-4 shrink-0 text-slate-900" strokeWidth={2} />
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-1 gap-y-2 pl-10 text-[14px]">
                <span className="mr-3 text-xs uppercase tracking-[0.16em] text-slate-400">Tần suất</span>
                {PHQ9_OPTIONS.map((opt, i) => {
                  const selected = data.phqAnswers[q.id] === opt.value
                  return (
                    <span key={opt.value} className="inline-flex items-center">
                      <button
                        type="button"
                        onClick={() => setAnswer(q.id, opt.value)}
                        className={`relative px-1 py-0.5 transition ${
                          selected
                            ? 'text-slate-900'
                            : 'text-slate-400 hover:text-slate-700'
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
                      {i < PHQ9_OPTIONS.length - 1 && (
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
  )
}

function Step3IntakeText({ data, updateData }) {
  // 3 trụ cột lifestyle, mỗi cái có icon + 3 lựa chọn visual.
  const sleepOptions = [
    { value: 'good', label: 'Tốt', desc: '7-9 giờ mỗi đêm', icon: Moon },
    { value: 'fair', label: 'Trung bình', desc: '5-7 giờ, hoặc không đều', icon: Moon },
    { value: 'poor', label: 'Kém', desc: 'Dưới 5 giờ, hoặc mất ngủ', icon: Moon },
  ]
  const exerciseOptions = [
    { value: 'regular', label: 'Thường xuyên', desc: 'Ba lần trở lên mỗi tuần', icon: Zap },
    { value: 'occasional', label: 'Thỉnh thoảng', desc: 'Một đến hai lần mỗi tuần', icon: Zap },
    { value: 'sedentary', label: 'Ít vận động', desc: 'Hầu như không', icon: Zap },
  ]
  const socialOptions = [
    { value: 'strong', label: 'Mạnh', desc: 'Gia đình và bạn bè luôn sẵn sàng', icon: Users },
    { value: 'moderate', label: 'Trung bình', desc: 'Có người để chia sẻ, không thường xuyên', icon: Users },
    { value: 'weak', label: 'Yếu, hoặc rất ít', desc: 'Phần lớn thời gian là một mình', icon: Users },
  ]
  const charCount = data.intakeText.trim().length

  return (
    <div>
      <div className="ed-fade mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
        <span className="text-slate-900">Ba.</span> Câu chuyện
      </div>

      <h2
        className="ed-rise text-[34px] font-medium leading-[1.1] tracking-[-0.015em] text-slate-900"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        Bạn đang mang
        <br />
        điều gì <em className="italic text-brand-700">nặng nhất</em>?
      </h2>

      <p className="ed-fade mt-4 text-[15px] leading-relaxed text-slate-600" style={{ animationDelay: '160ms' }}>
        Viết ra giống như bạn kể cho một người bạn. Không cần văn vẻ, không cần chỉn chu — chỉ
        cần thật. Thông tin này chỉ tham vấn viên bạn chọn đọc được.
      </p>

      {/* Mô tả — full-bleed textarea không border, chỉ underline */}
      <div className="ed-fade mt-10" style={{ animationDelay: '220ms' }}>
        <label htmlFor="intake-description" className="mb-2 block text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
          Mô tả tự do
        </label>
        <textarea
          id="intake-description"
          value={data.intakeText}
          onChange={(e) => updateData({ intakeText: e.target.value })}
          placeholder="Mình cảm thấy..."
          rows={6}
          className="w-full resize-none border-0 border-b-2 border-slate-200 bg-transparent px-0 py-3 text-[19px] leading-relaxed text-slate-900 placeholder:text-slate-300 focus:border-slate-900 focus:outline-none focus:ring-0"
          style={{ fontFamily: 'var(--font-serif)' }}
        />
        <div className="mt-2 flex items-baseline justify-between text-[12px]">
          <span className="text-slate-400">
            Càng cụ thể càng tốt — thời gian, tình huống, cảm xúc.
          </span>
          <span className={charCount > 0 ? 'text-slate-900' : 'text-slate-300'}>
            {charCount} ký tự
          </span>
        </div>
      </div>

      {/* 3 lifestyle groups — typography-driven, không card */}
      <div className="mt-16 space-y-12">
        <LifestyleGroup
          n="a"
          label="Giấc ngủ"
          helper="Đêm qua bạn ngủ được mấy giờ?"
          options={sleepOptions}
          value={data.lifestyle.sleep}
          onChange={(v) => updateData({ lifestyle: { ...data.lifestyle, sleep: v } })}
        />
        <LifestyleGroup
          n="b"
          label="Vận động thể chất"
          helper="Một tuần bạn vận động bao nhiêu lần?"
          options={exerciseOptions}
          value={data.lifestyle.exercise}
          onChange={(v) => updateData({ lifestyle: { ...data.lifestyle, exercise: v } })}
        />
        <LifestyleGroup
          n="c"
          label="Hỗ trợ xã hội"
          helper="Khi bạn cần kể ai đó nghe — bạn sẽ gọi ai?"
          options={socialOptions}
          value={data.lifestyle.socialSupport}
          onChange={(v) =>
            updateData({ lifestyle: { ...data.lifestyle, socialSupport: v } })
          }
        />
      </div>
    </div>
  )
}

/**
 * Lifestyle group — theo phong cách editorial: 3 lựa chọn đặt cạnh nhau
 * kiểu tờ báo. Không card, không shadow, không border đậm. Chỉ typography
 * và đường kẻ dưới. Click vào option là chọn — option được chọn có
 * đường kẻ trên dày hơn, label đậm.
 */
function LifestyleGroup({ n, label, helper, options, value, onChange }) {
  return (
    <div className="ed-rise">
      <div className="grid gap-2 border-t border-slate-300 pt-4 sm:grid-cols-12 sm:gap-6">
        <div className="sm:col-span-3">
          <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
            {n}
          </div>
          <h3
            className="mt-1 text-xl font-medium text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {label}
          </h3>
          <p className="mt-1 text-[12px] leading-relaxed text-slate-500">{helper}</p>
        </div>
        <div className="sm:col-span-9">
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {options.map((opt) => {
              const selected = value === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange(selected ? '' : opt.value)}
                  className={`flex w-full items-baseline gap-4 py-3 text-left transition ${
                    selected ? 'bg-slate-50/50' : 'hover:bg-slate-50/30'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center border transition ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span
                    className={`flex-1 text-[15px] font-medium ${
                      selected ? 'text-slate-900' : 'text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </span>
                  <span className="hidden flex-1 text-right text-[13px] text-slate-500 sm:inline">
                    {opt.desc}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

function Step4Goals({ data, updateData }) {
  const goals = data.goals.operationalGoals || []
  const toggle = (g) => {
    const next = goals.includes(g) ? goals.filter((x) => x !== g) : [...goals, g]
    updateData({ goals: { ...data.goals, operationalGoals: next } })
  }

  const candidates = [
    { label: 'Giảm lo lắng hằng ngày', note: 'Bớt cảm giác bất an không rõ nguyên nhân' },
    { label: 'Cải thiện giấc ngủ', note: 'Ngủ sâu hơn, thức dậy tỉnh táo hơn' },
    { label: 'Tăng hoạt động tích cực', note: 'Làm những điều khiến mình vui trở lại' },
    { label: 'Nhận diện suy nghĩ tiêu cực', note: 'Đặt tên được những vòng suy nghĩ lặp lại' },
    { label: 'Xây dựng kỹ năng thư giãn', note: 'Có một vài kỹ thuật để tự điều chỉnh' },
    { label: 'Cải thiện quan hệ', note: 'Giao tiếp với người thân, bạn bè tốt hơn' },
    { label: 'Tăng động lực công việc', note: 'Tìm lại ý nghĩa và hứng khởi' },
    { label: 'Quản lý cơn hoảng sợ', note: 'Có phản ứng thay thế khi lo lắng dâng lên' },
  ]
  const selectedCount = goals.length
  const hasBroad = data.goals.broadGoal.trim().length > 0

  return (
    <div>
      <div className="ed-fade mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
        <span className="text-slate-900">Bốn.</span> Hướng đi
      </div>

      <h2
        className="ed-rise text-[34px] font-medium leading-[1.1] tracking-[-0.015em] text-slate-900"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        Nếu mọi thứ
        <br />
        tốt hơn sau <em className="italic text-brand-700">tám tuần</em>,
        <br />
        bạn sẽ thấy mình <em className="italic">như thế nào?</em>
      </h2>

      {/* Mục tiêu chính — kiểu quote kéo dài */}
      <div className="ed-fade mt-10" style={{ animationDelay: '160ms' }}>
        <label htmlFor="broad-goal" className="mb-2 block text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
          Mục tiêu chính <span className="text-rose-500">*</span>
        </label>
        <div className="relative">
          <span
            className="absolute left-0 top-0 select-none text-5xl leading-none text-slate-200"
            style={{ fontFamily: 'var(--font-serif)' }}
            aria-hidden="true"
          >
            “
          </span>
          <textarea
            id="broad-goal"
            value={data.goals.broadGoal}
            onChange={(e) =>
              updateData({ goals: { ...data.goals, broadGoal: e.target.value } })
            }
            placeholder="Mình muốn…"
            rows={3}
            className="w-full resize-none border-0 border-b-2 border-slate-200 bg-transparent px-8 pb-2 pt-1 text-[19px] leading-relaxed text-slate-900 placeholder:text-slate-300 focus:border-slate-900 focus:outline-none focus:ring-0"
            style={{ fontFamily: 'var(--font-serif)' }}
          />
        </div>
        <p className="mt-2 text-[12px] text-slate-500">
          Gợi ý: dùng mẫu <em className="not-italic font-medium text-slate-700">"Mình muốn … trong vòng … tuần"</em> — dễ đo lường hơn.
        </p>
      </div>

      {/* Mục tiêu phổ biến — list editorial, ngăn bằng rule mỏng */}
      <div className="ed-fade mt-14" style={{ animationDelay: '240ms' }}>
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
            Hoặc chọn nhanh
          </span>
          {selectedCount > 0 && (
            <span className="text-[12px] text-slate-900">
              {String(selectedCount).padStart(2, '0')} mục tiêu
            </span>
          )}
        </div>
        <ul className="border-y border-slate-200">
          {candidates.map((c) => {
            const selected = goals.includes(c.label)
            return (
              <li key={c.label} className="border-b border-slate-200 last:border-b-0">
                <button
                  type="button"
                  onClick={() => toggle(c.label)}
                  className={`flex w-full items-baseline gap-4 py-4 text-left transition ${
                    selected ? 'bg-slate-50/50' : 'hover:bg-slate-50/30'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center border transition ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span
                    className={`flex-1 text-[15px] font-medium ${
                      selected ? 'text-slate-900' : 'text-slate-700'
                    }`}
                  >
                    {c.label}
                  </span>
                  <span className="hidden flex-1 text-right text-[13px] text-slate-500 sm:inline">
                    {c.note}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

function Step5Suitability({ data, updateData }) {
  // Bỏ hoàn toàn slider 0-100. 3 câu, mỗi câu là 1 nhóm lựa chọn theo
  // phong cách editorial (ngăn bằng rule mỏng, không card, không shadow).
  const motivationOptions = [
    { value: 0, label: 'Đang phân vân', desc: 'Mình chưa chắc có nên thay đổi' },
    { value: 33, label: 'Có chút', desc: 'Mình muốn thử xem sao' },
    { value: 66, label: 'Khá quyết tâm', desc: 'Mình sẵn sàng nỗ lực' },
    { value: 100, label: 'Rất cao', desc: 'Mình cam kết thay đổi ngay' },
  ]
  const timeOptions = [
    { value: 'weekly', label: 'Hằng tuần', desc: 'Bốn mươi lăm đến năm mươi phút mỗi buổi' },
    { value: 'biweekly', label: 'Hai tuần một lần', desc: 'Phù hợp ngân sách hoặc thời gian hạn chế' },
    { value: 'flexible', label: 'Linh hoạt', desc: 'Mình sắp xếp được theo lịch tham vấn viên' },
  ]
  const socialSupportOptions = [
    { value: 0, label: 'Một mình', desc: 'Không có ai để chia sẻ lúc này' },
    { value: 33, label: 'Vài người', desc: 'Có bạn bè hoặc người thân ở xa' },
    { value: 66, label: 'Gia đình, hoặc bạn thân', desc: 'Luôn sẵn sàng lắng nghe' },
    { value: 100, label: 'Vững vàng', desc: 'Có một hệ thống hỗ trợ tốt' },
  ]
  const setMotivation = (v) =>
    updateData({ suitability: { ...data.suitability, motivation: v } })
  const setSocialSupport = (v) =>
    updateData({ suitability: { ...data.suitability, socialSupport: v } })
  const setTime = (v) =>
    updateData({ suitability: { ...data.suitability, timeCommitment: v } })

  return (
    <div>
      <div className="ed-fade mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
        <span className="text-slate-900">Năm.</span> Khả năng
      </div>

      <h2
        className="ed-rise text-[34px] font-medium leading-[1.1] tracking-[-0.015em] text-slate-900"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        Ba câu cuối —
        <br />
        <em className="italic text-brand-700">trung thực</em> là đủ.
      </h2>

      <p className="ed-fade mt-4 text-[15px] leading-relaxed text-slate-600" style={{ animationDelay: '160ms' }}>
        Không có đáp án đúng. Chỉ cần chọn mức <em>gần nhất</em> với bạn — tham vấn viên sẽ tự
        điều chỉnh theo điều kiện thật của bạn.
      </p>

      <div className="mt-12 space-y-14">
        <EditorialQuestion
          n="i"
          question="Bạn có thực sự muốn thay đổi tình trạng hiện tại?"
          options={motivationOptions}
          value={data.suitability.motivation}
          onChange={setMotivation}
        />
        <EditorialQuestion
          n="ii"
          question="Bạn có thể dành bao nhiêu thời gian mỗi tuần?"
          options={timeOptions}
          value={data.suitability.timeCommitment}
          onChange={setTime}
        />
        <EditorialQuestion
          n="iii"
          question="Gia đình hoặc bạn bè có hỗ trợ bạn lúc này không?"
          options={socialSupportOptions}
          value={data.suitability.socialSupport}
          onChange={setSocialSupport}
        />
      </div>

      {/* Closing line — editorial farewell */}
      <div className="ed-fade mt-16 border-t border-slate-300 pt-6" style={{ animationDelay: '500ms' }}>
        <p
          className="text-[20px] font-medium leading-snug text-slate-900"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Khi bạn sẵn sàng, hệ thống sẽ gợi ý{' '}
          <em className="italic text-brand-700">ba đến năm tham vấn viên</em>{' '}
          phù hợp nhất — dựa trên câu chuyện, mục tiêu và nhịp sống của bạn.
        </p>
        <p className="mt-3 text-[12px] uppercase tracking-[0.18em] text-slate-400">
          Bạn luôn có thể quay lại điều chỉnh.
        </p>
      </div>
    </div>
  )
}

/**
 * Câu hỏi editorial — label bên trái (33%), lựa chọn xếp dọc bên phải (66%),
 * ngăn bằng rule mỏng. Chọn xong thì rule bên trái đổi sang đậm.
 */
function EditorialQuestion({ n, question, options, value, onChange }) {
  return (
    <div className="ed-rise">
      <div className="grid gap-6 border-t border-slate-300 pt-4 sm:grid-cols-12">
        <div className="sm:col-span-4">
          <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
            {n}
          </div>
          <h3
            className="mt-1 text-xl font-medium leading-snug text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {question}
          </h3>
        </div>
        <ul className="divide-y divide-slate-200 border-y border-slate-200 sm:col-span-8">
          {options.map((opt) => {
            const selected = value === opt.value
            return (
              <li key={String(opt.value)}>
                <button
                  type="button"
                  onClick={() => onChange(opt.value)}
                  className={`flex w-full items-baseline gap-4 py-3 text-left transition ${
                    selected ? 'bg-slate-50/50' : 'hover:bg-slate-50/30'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center border transition ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span
                    className={`flex-1 text-[15px] font-medium ${
                      selected ? 'text-slate-900' : 'text-slate-700'
                    }`}
                  >
                    {opt.label}
                  </span>
                  <span className="hidden flex-1 text-right text-[13px] text-slate-500 sm:inline">
                    {opt.desc}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}