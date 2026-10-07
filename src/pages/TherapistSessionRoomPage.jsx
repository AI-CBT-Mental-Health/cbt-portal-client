import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FileText,
  Home,
  Mic,
  MicOff,
  PhoneOff,
  Save,
  Sparkles,
  Target,
  Video,
  VideoOff,
} from 'lucide-react'

import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  DecorativeBlob,
  Input,
  Label,
  SectionHeading,
  Textarea,
} from '@/components/ui'
import { defaultAgenda, formatAgenda, validateAgenda } from '@/features/treatment/domain/sessionAgenda'
import { useAiSoapDraft } from '@/features/ai/data/useAi'
import { useToastStore } from '@/app/providers/toastStore'

/**
 * @file TherapistSessionRoomPage — full session workflow với 4 tabs.
 * 1. Bridging: review homework + agenda setup (10 min đầu)
 * 2. Live: video call với timer
 * 3. Notes: SOAP notes real-time
 * 4. Homework: assign mới + save session
 */
export function TherapistSessionRoomPage() {
  const navigate = useNavigate()
  const { sessionId } = useParams()
  const push = useToastStore((s) => s.push)

  const [tab, setTab] = useState('bridging')
  const [timeLeft, setTimeLeft] = useState(600)
  const [micOn, setMicOn] = useState(true)
  const [videoOn, setVideoOn] = useState(true)
  const [agenda] = useState(defaultAgenda(50))
  const [bridging, setBridging] = useState({
    homework: 'Bệnh nhân hoàn thành 3 thought records tuần qua. Tâm trạng cải thiện từ 70 → 50.',
    mood: 5,
    goals: 'Hoàn thành Thought Record 7-cột, chuẩn bị thử thách catastrophic thinking',
  })
  const [notes, setNotes] = useState('')
  const [transcript, setTranscript] = useState('')
  const [homeworkAssign, setHomeworkAssign] = useState([
    { handoutId: 'thought-record-7col', description: 'Hoàn thành 2 thought records 7-cột trong tuần' },
    { handoutId: 'mood-monitoring-chart', description: 'Tiếp tục theo dõi tâm trạng hằng ngày' },
  ])

  useEffect(() => {
    if (timeLeft <= 0) return
    const t = setInterval(() => setTimeLeft((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [timeLeft])

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const ss = String(timeLeft % 60).padStart(2, '0')
  const ready = timeLeft <= 0
  const agendaValidation = validateAgenda(agenda, 50)

  const saveSession = () => {
    push('success', 'Đã lưu session notes!')
    navigate('/therapist/dashboard')
  }

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Trực tuyến</h6>
        <h4>Phòng phiên <em>trực tuyến</em></h4>
        <p>
          Phiên trị liệu CBT #{sessionId || 'live'} — Buổi 4/8 (Trầm cảm) — 50 phút
        </p>
      </div>

      <Card>
        <CardContent className="p-3">
          <div className="flex gap-2 overflow-x-auto">
            {[
              { id: 'bridging', label: '1. Bridging', icon: ClipboardList },
              { id: 'live', label: '2. Live Session', icon: Video },
              { id: 'notes', label: '3. Notes', icon: FileText },
              { id: 'homework', label: '4. Homework', icon: Home },
            ].map((t) => {
              const Icon = t.icon
              const active = tab === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition ${
                    active ? 'bg-brand-500 text-white' : 'text-[var(--color-muted)] hover:bg-brand-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {tab === 'bridging' && (
        <BridgingTab
          bridging={bridging}
          setBridging={setBridging}
          transcript={transcript}
          setTranscript={setTranscript}
          agenda={agenda}
          validation={agendaValidation}
        />
      )}
      {tab === 'live' && (
        <LiveTab
          mm={mm}
          ss={ss}
          ready={ready}
          micOn={micOn}
          videoOn={videoOn}
          setMicOn={setMicOn}
          setVideoOn={setVideoOn}
          navigate={navigate}
        />
      )}
      {tab === 'notes' && (
        <NotesTab
          notes={notes}
          setNotes={setNotes}
          transcript={transcript}
          agenda={agenda.map((a) => a.item)}
          clientHistory={bridging.homework}
        />
      )}
      {tab === 'homework' && (
        <HomeworkTab homework={homeworkAssign} setHomework={setHomeworkAssign} onSave={saveSession} />
      )}
    </div>
  )
}

function BridgingTab({ bridging, setBridging, transcript, setTranscript, agenda, validation }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardContent className="space-y-3 p-6">
          <SectionHeading
            eyebrow="Bước 1: Bridging (10 phút đầu)"
            title="Review homework + tâm trạng + mục tiêu"
          />
          <div className="space-y-2">
            <Label>Homework review</Label>
            <Textarea
              value={bridging.homework}
              onChange={(e) => setBridging({ ...bridging, homework: e.target.value })}
              rows={3}
              placeholder="Bệnh nhân hoàn thành những gì? Học được gì?"
            />
          </div>
          <div className="space-y-2">
            <Label>Tâm trạng hiện tại (0-10)</Label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0"
                max="10"
                value={bridging.mood}
                onChange={(e) => setBridging({ ...bridging, mood: Number(e.target.value) })}
                className="flex-1"
              />
              <span className="w-12 text-right text-lg font-bold text-brand-700">
                {bridging.mood}
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Mục tiêu buổi hôm nay</Label>
            <Textarea
              value={bridging.goals}
              onChange={(e) => setBridging({ ...bridging, goals: e.target.value })}
              rows={2}
            />
          </div>
          <div className="space-y-2">
            <Label>
              Transcript buổi (paste transcript phiên — dùng để AI soạn SOAP note)
            </Label>
            <Textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              rows={4}
              placeholder="Paste transcript phiên trị liệu tại đây (sau khi kết thúc live tab)..."
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-6">
          <SectionHeading
            eyebrow="Bước 2: Agenda Setting"
            title={`Agenda hôm nay (${validation.totalMinutes} phút)`}
          />
          {validation.valid ? (
            <Alert variant="info">
              <div className="text-xs">
                <CheckCircle2 className="mr-1 inline h-3 w-3" /> Agenda hợp lệ ({validation.totalMinutes}/50 phút)
              </div>
            </Alert>
          ) : (
            <Alert variant="warning">
              <div className="text-xs">
                <AlertTriangle className="mr-1 inline h-3 w-3" />
                {validation.errors.join('; ')}
              </div>
            </Alert>
          )}
          <div className="space-y-2">
            {agenda.map((a, i) => (
              <div key={i} className="flex items-center gap-3 rounded-lg border p-2 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                  {i + 1}
                </span>
                <span className="flex-1">{a.item}</span>
                <Badge variant="info">{a.minutes} phút</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function LiveTab({ mm, ss, ready, micOn, videoOn, setMicOn, setVideoOn, navigate }) {
  return (
    <Card className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[#0c1228] to-[#18233a]" />
      <DecorativeBlob color="primary" size="lg" position="top-right" opacity={0.15} />
      <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.12} />
      <CardContent className="relative space-y-6 p-8 text-center text-white">
        <div className="text-7xl font-black tabular-nums tracking-tight">
          {mm}:{ss}
        </div>
        <p className="text-white/80">
          {ready ? 'Phiên đã sẵn sàng bắt đầu' : 'Phiên bắt đầu khi countdown = 00:00'}
        </p>
        <div className="mx-auto max-w-2xl rounded-xl border border-white/20 bg-white/5 p-6">
          <div className="aspect-video flex items-center justify-center rounded-lg bg-gradient-to-br from-purple-900 to-blue-900">
            <div className="text-center">
              <Video className="mx-auto h-16 w-16 opacity-50" />
              <p className="mt-2 text-sm text-white/70">Video stream area</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            variant={micOn ? 'brand' : 'destructive'}
            size="lg"
            onClick={() => setMicOn((v) => !v)}
            aria-pressed={!micOn}
          >
            {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            {micOn ? 'Mic' : 'Tắt mic'}
          </Button>
          <Button
            variant={videoOn ? 'brand' : 'destructive'}
            size="lg"
            onClick={() => setVideoOn((v) => !v)}
            aria-pressed={!videoOn}
          >
            {videoOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
            {videoOn ? 'Camera' : 'Bật camera'}
          </Button>
          <Button variant="brand" size="lg" disabled={!ready}>
            Bắt đầu phiên
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => navigate('/therapist/dashboard')}
            className="bg-white/10 text-white border-white/30 hover:bg-white/20"
          >
            <PhoneOff className="h-4 w-4" /> Rời phòng
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function NotesTab({ notes, setNotes, transcript, agenda, clientHistory }) {
  const templates = [
    { id: 'soap', name: 'SOAP Note', content: 'S: \nO: \nA: \nP: ' },
    { id: 'dart', name: 'DART', content: 'D - Describe: \nA - Analyze: \nR - Respond: \nT - Track: ' },
    { id: 'free', name: 'Tự do', content: '' },
  ]
  const [template, setTemplate] = useState('soap')
  const soapMutation = useAiSoapDraft()
  const { addToast } = useToastStore()

  const draftSoap = () => {
    if (!transcript || transcript.trim().length < 50) {
      addToast({
        type: 'warning',
        title: 'Transcript quá ngắn',
        description: 'Cần ít nhất 50 ký tự transcript để AI draft SOAP note.',
      })
      return
    }
    soapMutation.mutate(
      { transcript, agenda: agenda ?? [], clientHistory: clientHistory ?? '' },
      {
        onSuccess: (draft) => {
          if (!draft) {
            addToast({
              type: 'error',
              title: 'AI không trả lời',
              description: 'Vui lòng thử lại hoặc tự soạn SOAP note.',
            })
            return
          }
          const formatted =
            `S: ${draft.subjective || '(trống)'}\n\n` +
            `O: ${draft.objective || '(trống)'}\n\n` +
            `A: ${draft.assessment || '(trống)'}\n\n` +
            `P: ${draft.plan || '(trống)'}\n\n` +
            (draft.homeworkSuggestions?.length > 0
              ? `Homework gợi ý:\n${draft.homeworkSuggestions.map((h) => `- ${h}`).join('\n')}`
              : '')
          setNotes(formatted)
          setTemplate('soap')
          addToast({
            type: 'success',
            title: 'AI đã soạn SOAP note',
            description: 'Vui lòng review và chỉnh sửa trước khi lưu.',
          })
        },
        onError: () => {
          addToast({
            type: 'error',
            title: 'AI không trả lời',
            description: 'Vui lòng thử lại hoặc tự soạn SOAP note.',
          })
        },
      },
    )
  }

  return (
    <Card>
      <CardContent className="space-y-3 p-6">
        <SectionHeading eyebrow="Bước 3: Notes" title="Ghi chú phiên trị liệu" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {templates.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setTemplate(t.id)
                  setNotes(t.content)
                }}
                className={`cbt-filter-pill ${template === t.id ? 'active' : ''}`}
              >
                {t.name}
              </button>
            ))}
          </div>
          <Button
            variant="brand"
            size="sm"
            onClick={draftSoap}
            disabled={soapMutation.isPending}
            title="AI (kimi-k3) soạn SOAP note từ transcript"
          >
            <Sparkles className="h-4 w-4" />
            {soapMutation.isPending ? 'Đang soạn...' : 'AI soạn SOAP'}
          </Button>
        </div>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={12}
          placeholder="Ghi chú theo template đã chọn..."
          className="font-mono text-sm"
        />
        <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
          <span>Auto-saved mỗi 30s</span>
          <span>{notes.length} ký tự</span>
        </div>
      </CardContent>
    </Card>
  )
}

function HomeworkTab({ homework, setHomework, onSave }) {
  const addItem = () => {
    setHomework([...homework, { handoutId: 'thought-record-3col', description: '' }])
  }
  const removeItem = (idx) => {
    setHomework(homework.filter((_, i) => i !== idx))
  }
  const updateItem = (idx, patch) => {
    setHomework(homework.map((h, i) => (i === idx ? { ...h, ...patch } : h)))
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <SectionHeading
          eyebrow="Bước 4: Homework mới"
          title="Giao bài tập cho buổi tới"
        />
        <div className="space-y-3">
          {homework.map((hw, i) => (
            <div key={i} className="flex items-start gap-2 rounded-lg border p-3">
              <Target className="mt-1 h-4 w-4 shrink-0 text-brand-600" />
              <div className="flex-1 space-y-2">
                <select
                  value={hw.handoutId}
                  onChange={(e) => updateItem(i, { handoutId: e.target.value })}
                  className="cbt-input-pill w-full"
                >
                  <option value="thought-record-3col">Thought Record 3-cột</option>
                  <option value="thought-record-7col">Thought Record 7-cột</option>
                  <option value="mood-monitoring-chart">Mood Monitoring Chart</option>
                  <option value="activities-checklist">Activities Checklist</option>
                  <option value="tensing-pmr">Progressive Muscle Relaxation</option>
                  <option value="deep-breathing">Deep-Breathing 4-7-8</option>
                </select>
                <Textarea
                  value={hw.description}
                  onChange={(e) => updateItem(i, { description: e.target.value })}
                  placeholder="Hướng dẫn chi tiết..."
                  rows={2}
                />
              </div>
              <button
                onClick={() => removeItem(i)}
                className="text-xs text-red-600 hover:underline"
              >
                Xóa
              </button>
            </div>
          ))}
        </div>
        <Button variant="outline" onClick={addItem}>
          <Sparkles className="h-4 w-4" /> Thêm homework
        </Button>
        <div className="flex justify-end border-t pt-4">
          <Button variant="brand" size="lg" onClick={onSave}>
            <Save className="h-4 w-4" /> Lưu session
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}