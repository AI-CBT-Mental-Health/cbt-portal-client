import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Heart,
  MapPin,
  Phone,
  Shield,
  Siren,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Label,
  SectionHeading,
  Textarea,
} from '@/components/ui'
import { EditorialHero } from '@/components/ui/editorial'
import { useSaveSafetyPlan, useSafetyPlan } from '@/features/clinical/data/useClinical'
import { useCrisisResources } from '@/features/crisis/data/useCrisisResources'
import {
  buildSafetyPlan,
  hotlinePriority,
  toHotlineCard,
  validateSafetyPlan,
  calculateSafetyPlanCompletion,
} from '@/features/crisis/domain/safetyPlan'

/**
 * @file ClientCrisisSupportPage — Hard-block destination khi PHQ-9 Q9 ≥ 1 hoặc score ≥ 15.
 * Hiển thị hotline cards, Stanley-Brown Safety Plan builder (6 bước).
 *
 * Cả hotline lẫn safety plan đã sang BE:
 *  - hotline: `GET /crisis/hotlines` (trước đây import thẳng
 *    `public/data/crisis-resources.json` — tức là số điện thoại cứu người nằm
 *    trong bundle của FE, không sửa được ngoài production và không có audit).
 *  - plan: `GET/POST /crisis/safety-plan*` (trước đây chỉ `localStorage` — tham
 *    vấn viên không bao giờ thấy kế hoạch an toàn mà bệnh nhân đã lập).
 */
export function ClientCrisisSupportPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const push = useToastStore((s) => s.push)

  const phqResult = location.state?.phqResult
  const fromIntake = location.state?.fromIntake || false

  const { data: hotlinesData, isLoading: hotlinesLoading } = useCrisisResources()
  const { data: savedPlanData } = useSafetyPlan()
  const savePlanMutation = useSaveSafetyPlan()

  const [step, setStep] = useState(1)
  // Khởi tạo từ plan đã lưu nếu có — bệnh nhân quay lại sau lần khủng hoảng
  // trước không phải soạn lại 6 bước từ đầu.
  const [plan, setPlan] = useState(() =>
    buildSafetyPlan(
      savedPlanData?.plan || {
        clientId: 'current',
        warningSigns: [],
        internalCoping: [],
        socialDistractions: [],
        supportContacts: [],
        professionalContacts: [],
        lethalMeans: [],
        reasonsToLive: [],
        location: '',
        emergencyContact: '',
      },
    ),
  )
  const [confirmSafe, setConfirmSafe] = useState(false)

  // `toHotlineCard` chuẩn hoá entity của BE (`available24h: boolean`) về shape
  // UI dùng (`availability: string`). Làm ở đây một lần thay vì rải ở từng chỗ.
  const hotlines = (hotlinesData?.hotlines || []).map(toHotlineCard)
  const planId = savedPlanData?.plan?.id
  const completion = calculateSafetyPlanCompletion(plan)

  const updatePlan = (patch) => setPlan((p) => ({ ...p, ...patch }))

  const addItem = (key, value) => {
    if (!value?.trim()) return
    updatePlan({ [key]: [...(plan[key] || []), value.trim()] })
  }

  const removeItem = (key, idx) => {
    updatePlan({ [key]: plan[key].filter((_, i) => i !== idx) })
  }

  const savePlan = async () => {
    const validation = validateSafetyPlan(plan)
    if (!validation.valid) {
      push('error', `Cần hoàn thiện: ${validation.missingSteps.join(', ')}`)
      return
    }
    try {
      // BE tự validate lại bằng `validateSafetyPlan` phía server và trả
      // `completionPercent`; ta dùng kết quả đó để không tự tính 2 lần.
      await savePlanMutation.mutateAsync({ plan, planId })
      push('success', 'Đã lưu Safety Plan!')
      setStep(3)
    } catch (err) {
      push('error', err?.message || 'Không lưu được Safety Plan. Vui lòng thử lại.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Crisis alert banner */}
      {phqResult?.crisis && (
        <Alert variant="crisis">
          <div className="flex items-start gap-3">
            <Siren className="h-6 w-6 shrink-0 animate-pulse" />
            <div>
              <strong className="text-base">Phát hiện ý nghĩ tự hại.</strong>{' '}
              {phqResult.severity?.description}
              <p className="mt-2 text-sm">
                Vui lòng <strong>gọi 115</strong> hoặc liên hệ người thân ngay lập tức. Brief CBT
                không phù hợp trong tình huống này.
              </p>
            </div>
          </div>
        </Alert>
      )}

      {phqResult?.score >= 15 && !phqResult.crisis && (
        <Alert variant="warning">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 shrink-0" />
            <div>
              <strong className="text-base">Mức độ nghiêm trọng ({phqResult.score}/27).</strong>{' '}
              {phqResult.severity?.description}
              <p className="mt-2 text-sm">
                Chúng tôi khuyến nghị bạn liên hệ chuyên gia y tế trước khi tiếp tục.
              </p>
            </div>
          </div>
        </Alert>
      )}

      <EditorialHero
        eyebrow="Hỗ trợ khẩn cấp"
        title="Bạn"
        em="không một mình"
        description="Những đường dây dưới đây hoạt động 24/7, miễn phí và bảo mật."
      />

      {step === 1 && (
        <Step1Hotlines
          hotlines={hotlines}
          isLoading={hotlinesLoading}
          plan={plan}
          updatePlan={updatePlan}
          onContinue={() => setStep(2)}
        />
      )}
      {step === 2 && (
        <Step2SafetyPlan
          plan={plan}
          addItem={addItem}
          removeItem={removeItem}
          completion={completion}
          isSaving={savePlanMutation.isPending}
          onBack={() => setStep(1)}
          onSave={savePlan}
        />
      )}
      {step === 3 && (
        <Step3Done
          plan={plan}
          confirmSafe={confirmSafe}
          setConfirmSafe={setConfirmSafe}
          onContinue={() => {
            if (confirmSafe) navigate('/client/dashboard')
            else push('error', 'Vui lòng xác nhận bạn đã nhận hỗ trợ')
          }}
        />
      )}
    </div>
  )
}

function Step1Hotlines({ hotlines, isLoading, plan, updatePlan, onContinue }) {
  const [location, setLocation] = useState(plan.location)
  const [emergencyContact, setEmergencyContact] = useState(plan.emergencyContact)

  return (
    <>
      {/* Emergency call cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading && (
          <p className="text-sm text-[var(--color-muted)] md:col-span-2 lg:col-span-3">
            Đang tải đường dây khẩn cấp…
          </p>
        )}
        {/* Sắp xếp lại: đường dây cứu người (115) và khủng hoảng (111) luôn
            lên đầu. Trước đây lấy `slice(0, 6)` theo thứ tự file JSON — nếu DB
            xếp khác thì số cứu người có thể không xuất hiện, mà đây là màn
            hình khủng hoảng, thiếu số là thiếu an toàn. */}
        {[...hotlines]
          .sort((a, b) => hotlinePriority(a) - hotlinePriority(b))
          .slice(0, 6)
          .map((h) => (
            <Card key={h.id} className="border-2 border-red-200">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase text-[var(--color-muted)]">
                      {h.type === 'crisis' && '🌃 Khủng hoảng'}
                      {h.type === 'emergency' && '🚨 Cấp cứu'}
                      {h.type === 'psychological' && '🧠 Tâm lý'}
                      {h.type === 'facility' && '🏥 Bệnh viện'}
                      {h.type === 'text' && '💬 Tin nhắn'}
                    </div>
                    <h3 className="mt-1 font-bold">{h.name}</h3>
                  </div>
                  {h.type === 'emergency' && (
                    <Siren className="h-5 w-5 animate-pulse text-red-500" />
                  )}
                </div>

                <a
                  href={`tel:${h.phone}`}
                  className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-lg font-bold text-red-700 hover:bg-red-100"
                >
                  <Phone className="h-5 w-5" />
                  {h.phone}
                </a>

                <div className="mt-3 space-y-1 text-xs text-[var(--color-muted)]">
                  <div className="flex items-center gap-1">
                    <Shield className="h-3 w-3" />
                    {h.availability}
                  </div>
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {h.region}
                  </div>
                  {h.address && (
                    <div className="flex items-start gap-1">
                      <Building2 className="mt-0.5 h-3 w-3 shrink-0" />
                      {h.address}
                    </div>
                  )}
                </div>

                {h.description && <p className="mt-2 text-xs">{h.description}</p>}
              </CardContent>
            </Card>
          ))}
      </div>

      {/* Location & emergency contact */}
      <Card>
        <CardContent className="space-y-4 p-6">
          <SectionHeading
            size="sm"
            eyebrow="Bước tiếp theo"
            title="Thông tin khẩn cấp của bạn"
            description="Để chúng tôi có thể hỗ trợ routing nếu cần."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="location">
                <MapPin className="mr-1 inline h-4 w-4" />
                Vị trí hiện tại
              </Label>
              <Input
                id="location"
                placeholder="Ví dụ: Hà Nội, Quận 1, TP.HCM..."
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value)
                  updatePlan({ location: e.target.value })
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emergency">
                <Phone className="mr-1 inline h-4 w-4" />
                Số khẩn cấp (người thân)
              </Label>
              <Input
                id="emergency"
                placeholder="09xx xxx xxx"
                value={emergencyContact}
                onChange={(e) => {
                  setEmergencyContact(e.target.value)
                  updatePlan({ emergencyContact: e.target.value })
                }}
              />
            </div>
          </div>

          <Button variant="brand" size="lg" onClick={onContinue} className="w-full">
            Tiếp tục: Tạo Safety Plan <Shield className="ml-2 h-4 w-4" />
          </Button>
        </CardContent>
      </Card>
    </>
  )
}

function Step2SafetyPlan({ plan, addItem, removeItem, completion, onBack, onSave }) {
  const [newItems, setNewItems] = useState({})

  const sections = [
    {
      key: 'warningSigns',
      title: '1. Warning Signs — Dấu hiệu cảnh báo',
      description: 'Suy nghĩ, hình ảnh, tâm trạng, hành vi khi khủng hoảng sắp đến',
      examples: 'VD: suy nghĩ "không còn gì để sống", cô lập xã hội',
    },
    {
      key: 'internalCoping',
      title: '2. Internal Coping — Tự đối phó',
      description: 'Việc tự làm (không liên hệ ai) để giảm khủng hoảng',
      examples: 'VD: deep-breathing 4-7-8, PMR, imagery, đi bộ 15 phút',
    },
    {
      key: 'socialDistractions',
      title: '3. Social Distractions — Phân tâm xã hội',
      description: 'Người/địa điểm giúp phân tâm khỏi suy nghĩ khủng hoảng',
      examples: 'VD: gọi bạn, đi quán cà phê, công viên',
    },
    {
      key: 'supportContacts',
      title: '4. People I Can Ask for Help — Người nhờ giúp',
      description: 'Gia đình/bạn bè có thể gọi khi khủng hoảng (LƯU SỐ)',
      examples: 'VD: Mẹ - 09xx, Bạn thân - 09xx',
    },
    {
      key: 'professionalContacts',
      title: '5. Professionals & Agencies — Chuyên gia',
      description: 'Bác sĩ tâm lý, đường dây nóng, bệnh viện',
      examples: 'VD: Tham vấn viên - 09xx, 111, BV Tâm thần TW1',
    },
    {
      key: 'lethalMeans',
      title: '6. Making Environment Safe — Giảm phương tiện tự hại',
      description: 'Loại bỏ/khóa vật có thể gây hại',
      examples: 'VD: khóa thuốc, giao dao cho người thân',
    },
  ]

  return (
    <>
      {/* Progress */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <SectionHeading
              size="sm"
              eyebrow="Stanley-Brown Safety Plan"
              title="Tiến độ hoàn thành"
            />
            <Badge variant="info" className="text-base">
              {completion}%
            </Badge>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-brand-50">
            <div
              className="h-full rounded-full bg-eduwell transition-all duration-500"
              style={{ width: `${completion}%` }}
            />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {sections.map((s) => (
          <Card key={s.key}>
            <CardContent className="space-y-3 p-6">
              <div>
                <h3 className="font-bold">{s.title}</h3>
                <p className="text-sm text-[var(--color-muted)]">{s.description}</p>
                <p className="mt-1 text-xs italic text-[var(--color-muted)]">{s.examples}</p>
              </div>

              <ul className="space-y-2">
                {(plan[s.key] || []).map((item, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {item}
                    </span>
                    <button
                      onClick={() => removeItem(s.key, i)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Xóa
                    </button>
                  </li>
                ))}
              </ul>

              <div className="flex gap-2">
                <Input
                  placeholder={`Thêm cho ${s.title.split('—')[0].trim()}...`}
                  value={newItems[s.key] || ''}
                  onChange={(e) => setNewItems({ ...newItems, [s.key]: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      addItem(s.key, newItems[s.key])
                      setNewItems({ ...newItems, [s.key]: '' })
                    }
                  }}
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    addItem(s.key, newItems[s.key])
                    setNewItems({ ...newItems, [s.key]: '' })
                  }}
                >
                  +
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Optional: reasons to live */}
        <Card>
          <CardContent className="space-y-3 p-6">
            <div>
              <h3 className="font-bold">7. Reasons for Living — Lý do để sống (tùy chọn)</h3>
              <p className="text-sm text-[var(--color-muted)]">
                Những điều khiến cuộc sống có ý nghĩa, giúp bạn vượt qua khó khăn
              </p>
            </div>
            <ul className="space-y-2">
              {(plan.reasonsToLive || []).map((item, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-lg bg-pink-50 px-3 py-2 text-sm"
                >
                  <span className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-pink-600" />
                    {item}
                  </span>
                  <button
                    onClick={() => removeItem('reasonsToLive', i)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Xóa
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <Input
                placeholder="Lý do để sống..."
                value={newItems.reasonsToLive || ''}
                onChange={(e) => setNewItems({ ...newItems, reasonsToLive: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    addItem('reasonsToLive', newItems.reasonsToLive)
                    setNewItems({ ...newItems, reasonsToLive: '' })
                  }
                }}
              />
              <Button
                variant="outline"
                onClick={() => {
                  addItem('reasonsToLive', newItems.reasonsToLive)
                  setNewItems({ ...newItems, reasonsToLive: '' })
                }}
              >
                +
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          ← Quay lại hotline
        </Button>
        <Button variant="brand" size="lg" onClick={onSave}>
          <Shield className="h-4 w-4" /> Lưu Safety Plan
        </Button>
      </div>
    </>
  )
}

function Step3Done({ confirmSafe, setConfirmSafe, onContinue }) {
  return (
    <Card>
      <CardContent className="space-y-4 p-8 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
        <h2 className="text-2xl font-bold">Đã lưu Safety Plan thành công</h2>
        <p className="text-[var(--color-muted)]">
          Safety Plan đã được lưu vào tài khoản của bạn. Trong trường hợp khẩn cấp, làm theo 6 bước
          theo thứ tự.
        </p>
        <Alert variant="warning">
          <div className="text-left text-sm">
            <strong>Quan trọng:</strong> Brief CBT không phù hợp khi bạn đang trong tình trạng khủng
            hoảng cấp. Vui lòng liên hệ hotline trước. Sau khi ổn định, bạn có thể quay lại hệ thống
            để tiếp tục trị liệu.
          </div>
        </Alert>

        <label className="flex cursor-pointer items-center justify-center gap-3 rounded-lg border-2 border-brand-200 bg-brand-50 p-4">
          <input
            type="checkbox"
            checked={confirmSafe}
            onChange={(e) => setConfirmSafe(e.target.checked)}
            className="h-5 w-5"
          />
          <span className="text-sm">
            Tôi xác nhận đã nhận hỗ trợ từ hotline hoặc người thân và đang trong trạng thái an toàn.
          </span>
        </label>

        <Button variant="brand" size="lg" onClick={onContinue} disabled={!confirmSafe}>
          Tiếp tục sử dụng portal <Users className="ml-2 h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  )
}
