import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileCheck,
  Heart,
  Phone,
  Shield,
  Sparkles,
  Target,
} from 'lucide-react'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Alert,
  Button,
  Card,
  CardContent,
  DecorativeBlob,
  SectionHeading,
  Textarea,
} from '@/components/ui'
import { useScorePhq9 } from '@/features/clinical/data/useClinical'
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
export function ClientIntakePage() {
  const push = useToastStore((s) => s.push)
  const navigate = useNavigate()
  const scorePhq9Mutation = useScorePhq9()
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

    // Chuyên môn + nhóm đối tượng do BE suy ra từ `intakeText` khi gọi
    // `/counselors/match/ranked` — không tự đoán ở FE nữa vì thuật toán này
    // đã có sẵn ở server (`modules/matching/domain/matcher.ts`).
    const intakePayload = {
      phqResult,
      intakeText: data.intakeText,
      goals: data.goals,
      suitability: data.suitability,
    }
    // Lưu vào sessionStorage làm fallback khi user F5 hoặc navigate qua
    // sidebar — `location.state` chỉ tồn tại trong 1 lần navigate qua Link
    // có `state`, mất khi refresh hoặc click Link từ dashboard.
    try {
      sessionStorage.setItem('cbt-intake-context', JSON.stringify(intakePayload))
    } catch {
      // sessionStorage có thể đầy / bị block — không phải lỗi nghiêm trọng,
      // chỉ làm mất khả năng F5-thấy-lại context.
    }
    push('success', 'Hoàn thành đánh giá!')
    navigate('/client/counselors', { state: intakePayload })
  }

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Đánh giá ban đầu</h6>
        <h4>Intake <em>5 bước</em></h4>
        <p>Trước khi bắt đầu trị liệu, chúng tôi cần hiểu rõ tình trạng và mục tiêu của bạn.</p>
      </div>

      {/* Stepper */}
      <Card>
        <CardContent className="p-6">
          <Stepper currentStep={step} totalSteps={totalSteps} />
        </CardContent>
      </Card>

      <div className="cbt-stagger">
        {step === 1 && <Step1Consent data={data} updateData={updateData} />}
        {step === 2 && <Step2Phq9 data={data} updateData={updateData} />}
        {step === 3 && <Step3IntakeText data={data} updateData={updateData} />}
        {step === 4 && <Step4Goals data={data} updateData={updateData} />}
        {step === 5 && <Step5Suitability data={data} updateData={updateData} />}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={prev} disabled={step === 1}>
          <ArrowLeft className="h-4 w-4" /> Quay lại
        </Button>
        {step < totalSteps ? (
          <Button
            variant="brand"
            size="lg"
            onClick={next}
            disabled={!canProceed() || scorePhq9Mutation.isPending}
          >
            {scorePhq9Mutation.isPending ? 'Đang lưu kết quả…' : 'Tiếp tục'}{' '}
            <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            variant="brand"
            size="lg"
            onClick={finish}
            disabled={!canProceed() || scorePhq9Mutation.isPending}
          >
            <Sparkles className="h-4 w-4" />
            {scorePhq9Mutation.isPending ? 'Đang hoàn tất…' : 'Hoàn thành'}
          </Button>
        )}
      </div>
    </div>
  )
}

function Stepper({ currentStep, totalSteps }) {
  const steps = [
    { num: 1, label: 'Đồng ý', icon: FileCheck },
    { num: 2, label: 'PHQ-9', icon: Heart },
    { num: 3, label: 'Tình trạng', icon: Target },
    { num: 4, label: 'Mục tiêu', icon: Sparkles },
    { num: 5, label: 'Suitability', icon: Shield },
  ]
  return (
    <div className="flex items-center justify-between">
      {steps.map((s, i) => {
        const Icon = s.icon
        const done = currentStep > s.num
        const active = currentStep === s.num
        return (
          <div key={s.num} className="flex flex-1 items-center">
            <div className="flex flex-col items-center">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold transition ${
                  done
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : active
                      ? 'border-brand-500 bg-brand-500 text-white'
                      : 'border-[var(--color-border)] bg-white text-[var(--color-muted)]'
                }`}
              >
                {done ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-4 w-4" />}
              </div>
              <div
                className={`mt-2 text-xs font-medium ${
                  active ? 'text-brand-700' : done ? 'text-emerald-700' : 'text-[var(--color-muted)]'
                }`}
              >
                {s.label}
              </div>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`mx-2 h-0.5 flex-1 ${
                  currentStep > s.num ? 'bg-emerald-500' : 'bg-[var(--color-border)]'
                }`}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

function Step1Consent({ data, updateData }) {
  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <SectionHeading eyebrow="Bước 1/5" title="Đồng ý tham gia" />
        <div className="space-y-3 rounded-lg bg-blue-50 p-4 text-sm leading-relaxed">
          <p>
            <strong>Trị liệu nhận thức - hành vi (CBT)</strong> là phương pháp trị liệu dựa trên bằng chứng,
            giúp bạn nhận diện và thay đổi suy nghĩ cũng như hành vi không có lợi.
          </p>
          <p>
            Quy trình gồm <strong>4-8 buổi trị liệu</strong> (Brief CBT) qua video/chat ẩn danh,
            kèm bài tập về nhà hằng tuần. Bạn có quyền dừng bất cứ lúc nào.
          </p>
          <p>
            Mọi thông tin được bảo mật theo tiêu chuẩn <strong>HIPAA</strong>. Trong trường hợp
            phát hiện ý nghĩ tự hại, hệ thống sẽ tự động hiển thị đường dây khẩn cấp và yêu cầu
            bạn liên hệ hỗ trợ chuyên nghiệp.
          </p>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <strong>Trần trọng lưu ý:</strong> Nếu bạn đang trong tình trạng khẩn cấp,
              vui lòng gọi <strong>115</strong> (Cấp cứu y tế) hoặc <strong>111</strong> (Bảo vệ trẻ em) ngay lập tức.
            </div>
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-lg border-2 border-brand-200 bg-brand-50 p-4 transition hover:border-brand-400">
          <input
            type="checkbox"
            checked={data.consent}
            onChange={(e) => updateData({ consent: e.target.checked })}
            className="mt-1 h-5 w-5 cursor-pointer"
          />
          <span className="text-sm">
            Tôi đã đọc và đồng ý với các điều khoản trên. Tôi hiểu rằng đây là dịch vụ hỗ trợ tâm lý
            và không thay thế chẩn đoán y khoa.
          </span>
        </label>
      </CardContent>
    </Card>
  )
}

function Step2Phq9({ data, updateData }) {
  const setAnswer = (qid, val) =>
    updateData({ phqAnswers: { ...data.phqAnswers, [qid]: val } })
  const progress = Math.round(
    (Object.keys(data.phqAnswers).length / PHQ9_QUESTIONS.length) * 100,
  )

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <SectionHeading
          eyebrow="Bước 2/5"
          title="Sàng lọc PHQ-9"
          description="9 câu hỏi đánh giá mức độ trầm cảm trong 2 tuần qua."
        />

        <div className="sticky top-20 z-10 rounded-lg border border-[var(--color-border)] bg-white/95 p-3 backdrop-blur-md">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-[var(--color-muted)]">Tiến độ</span>
            <span className="font-bold text-brand-600">{progress}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-50">
            <div
              className="h-full rounded-full bg-eduwell transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="space-y-3">
          {PHQ9_QUESTIONS.map((q, idx) => (
            <div key={q.id} className="rounded-lg border border-[var(--color-border)] p-4">
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                  {idx + 1}
                </span>
                <div className="flex-1">
                  <div className="text-sm font-medium leading-relaxed">{q.text}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {PHQ9_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setAnswer(q.id, opt.value)}
                        className={`cbt-filter-pill ${data.phqAnswers[q.id] === opt.value ? 'active' : ''}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function Step3IntakeText({ data, updateData }) {
  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <SectionHeading
          eyebrow="Bước 3/5"
          title="Tình trạng của bạn"
          description="Mô tả chi tiết để tham vấn viên hiểu rõ hơn."
        />

        <div className="space-y-2">
          <label htmlFor="intake-description" className="text-sm font-medium">
            Mô tả tình trạng hiện tại <span className="text-red-500">*</span>
          </label>
          <Textarea
            id="intake-description"
            value={data.intakeText}
            onChange={(e) => updateData({ intakeText: e.target.value })}
            placeholder="Ví dụ: Mình cảm thấy lo lắng trước mỗi kỳ thi, mất ngủ 3 đêm qua, không muốn gặp bạn bè..."
            rows={5}
          />
          <p className="text-xs text-[var(--color-muted)]">
            AI sẽ dùng thông tin này để gợi ý chuyên môn tham vấn viên phù hợp.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-2">
            <label htmlFor="lifestyle-sleep" className="text-sm font-medium">Giấc ngủ</label>
            <select
              id="lifestyle-sleep"
              value={data.lifestyle.sleep}
              onChange={(e) =>
                updateData({ lifestyle: { ...data.lifestyle, sleep: e.target.value } })
              }
              className="cbt-input-pill w-full"
            >
              <option value="">Chọn...</option>
              <option value="good">Tốt (7-9h/đêm)</option>
              <option value="fair">Trung bình (5-7h)</option>
              <option value="poor">Kém (&lt;5h hoặc mất ngủ)</option>
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="lifestyle-exercise" className="text-sm font-medium">Vận động</label>
            <select
              id="lifestyle-exercise"
              value={data.lifestyle.exercise}
              onChange={(e) =>
                updateData({ lifestyle: { ...data.lifestyle, exercise: e.target.value } })
              }
              className="cbt-input-pill w-full"
            >
              <option value="">Chọn...</option>
              <option value="regular">Thường xuyên (3+ lần/tuần)</option>
              <option value="occasional">Thỉnh thoảng (1-2 lần/tuần)</option>
              <option value="sedentary">Ít vận động</option>
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="lifestyle-social" className="text-sm font-medium">Hỗ trợ xã hội</label>
            <select
              id="lifestyle-social"
              value={data.lifestyle.socialSupport}
              onChange={(e) =>
                updateData({ lifestyle: { ...data.lifestyle, socialSupport: e.target.value } })
              }
              className="cbt-input-pill w-full"
            >
              <option value="">Chọn...</option>
              <option value="strong">Mạnh (gia đình/bạn bè hỗ trợ)</option>
              <option value="moderate">Trung bình</option>
              <option value="weak">Yếu/ít</option>
            </select>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function Step4Goals({ data, updateData }) {
  const goals = data.goals.operationalGoals || []
  const toggle = (g) => {
    const next = goals.includes(g) ? goals.filter((x) => x !== g) : [...goals, g]
    updateData({ goals: { ...data.goals, operationalGoals: next } })
  }

  const candidates = [
    'Giảm lo lắng hằng ngày',
    'Cải thiện giấc ngủ',
    'Tăng hoạt động pleasant',
    'Nhận diện suy nghĩ tiêu cực',
    'Xây dựng kỹ năng thư giãn',
    'Cải thiện quan hệ',
    'Tăng motivation công việc',
    'Quản lý cơn hoảng sợ',
  ]

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <SectionHeading
          eyebrow="Bước 4/5"
          title="Mục tiêu điều trị"
          description="Đặt mục tiêu cụ thể giúp đo lường tiến triển."
        />

        <div className="space-y-2">
          <label htmlFor="broad-goal" className="text-sm font-medium">
            Mục tiêu chính <span className="text-red-500">*</span>
          </label>
          <Textarea
            id="broad-goal"
            value={data.goals.broadGoal}
            onChange={(e) =>
              updateData({ goals: { ...data.goals, broadGoal: e.target.value } })
            }
            placeholder="Ví dụ: Mình muốn giảm lo lắng trước khi thi và cải thiện giấc ngủ trong vòng 8 tuần."
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <span className="text-sm font-medium">Mục tiêu cụ thể (chọn nhiều)</span>
          <div className="flex flex-wrap gap-2">
            {candidates.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => toggle(g)}
                className={`cbt-filter-pill ${goals.includes(g) ? 'active' : ''}`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function Step5Suitability({ data, updateData }) {
  const motivation = data.suitability.motivation || 0
  const social = data.suitability.socialSupport || 0

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <SectionHeading
          eyebrow="Bước 5/5"
          title="Đánh giá phù hợp"
          description="Giúp đảm bảo Brief CBT phù hợp với bạn."
        />

        <div className="space-y-4">
          <div>
            <label htmlFor="suitability-motivation" className="text-sm font-medium">
              Mức độ motivation thay đổi (0-100)
            </label>
            <div className="mt-2 flex items-center gap-3">
              <input
                id="suitability-motivation"
                type="range"
                min="0"
                max="100"
                value={motivation}
                onChange={(e) =>
                  updateData({
                    suitability: { ...data.suitability, motivation: Number(e.target.value) },
                  })
                }
                className="flex-1"
              />
              <span className="w-12 text-right font-bold text-brand-700">{motivation}</span>
            </div>
            <p className="mt-1 text-xs text-[var(--color-muted)]">
              Bạn có thực sự muốn thay đổi tình trạng hiện tại?
            </p>
          </div>

          <div>
            <label htmlFor="suitability-time-commitment" className="text-sm font-medium">Cam kết thời gian</label>
            <select
              id="suitability-time-commitment"
              value={data.suitability.timeCommitment}
              onChange={(e) =>
                updateData({
                  suitability: { ...data.suitability, timeCommitment: e.target.value },
                })
              }
              className="cbt-input-pill mt-2 w-full"
            >
              <option value="">Chọn...</option>
              <option value="weekly">Hằng tuần (45-50 phút/buổi)</option>
              <option value="biweekly">2 tuần/lần</option>
              <option value="flexible">Linh hoạt</option>
            </select>
          </div>

          <div>
            <label htmlFor="suitability-social-support" className="text-sm font-medium">Hỗ trợ xã hội (0-100)</label>
            <div className="mt-2 flex items-center gap-3">
              <input
                id="suitability-social-support"
                type="range"
                min="0"
                max="100"
                value={social}
                onChange={(e) =>
                  updateData({
                    suitability: { ...data.suitability, socialSupport: Number(e.target.value) },
                  })
                }
                className="flex-1"
              />
              <span className="w-12 text-right font-bold text-brand-700">{social}</span>
            </div>
            <p className="mt-1 text-xs text-[var(--color-muted)]">
              Gia đình/bạn bè có hỗ trợ bạn trong quá trình trị liệu?
            </p>
          </div>
        </div>

        <Alert variant="info">
          <div className="text-sm">
            <strong>Sau khi hoàn thành:</strong> Hệ thống sẽ gợi ý {`3-5 tham vấn viên`} phù hợp
            dựa trên PHQ-9, mục tiêu và profile của bạn.
          </div>
        </Alert>
      </CardContent>
    </Card>
  )
}