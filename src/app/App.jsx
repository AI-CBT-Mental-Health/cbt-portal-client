import {
  Home,
  ClipboardList,
  Users,
  CalendarDays,
  MessageCircle,
  BookOpen,
  HeartPulse,
  ShieldAlert,
  UserCheck,
  BarChart3,
  LogOut,
  Send,
  ChevronRight,
  Check,
  X,
  Star,
  Clock,
  PlusCircle,
  AlertTriangle,
  Sparkles,
  NotebookPen,
  Library,
  Phone,
  Lock,
  Mail,
  UserPlus,
  LogIn,
  Eye,
} from 'lucide-react'
import React, { useEffect, useMemo, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts'

/* ---------------------------------------------------------------------- */
/* Theme                                                                   */
/* ---------------------------------------------------------------------- */

function ThemeStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400;7..72,500;7..72,600;7..72,700&family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap');

      .an-nhien { font-family: 'Be Vietnam Pro', sans-serif; }
      .an-nhien .serif { font-family: 'Literata', serif; }

      .an-nhien {
        --bg: #F1EFE5;
        --surface: #FFFFFF;
        --surface-soft: #E8E6D9;
        --sidebar: #253A30;
        --sidebar-hover: #33493D;
        --sidebar-text: #E7E4D6;
        --sidebar-text-soft: #A9B7AC;
        --ink: #212821;
        --ink-soft: #5B655D;
        --border: #DAD6C6;
        --primary: #3E5C4E;
        --primary-deep: #2B4238;
        --primary-soft: #DDE4DC;
        --accent: #B07C4F;
        --accent-soft: #EFE0CD;
        --danger: #AE4A3D;
        --danger-soft: #F3DDD8;
        --success: #4C7A54;
        --success-soft: #DEEBDD;
      }

      .an-nhien .bg-app { background: var(--bg); }
      .an-nhien .bg-surface { background: var(--surface); }
      .an-nhien .bg-surface-soft { background: var(--surface-soft); }
      .an-nhien .bg-sidebar { background: var(--sidebar); }
      .an-nhien .bg-primary { background: var(--primary); }
      .an-nhien .bg-primary-deep { background: var(--primary-deep); }
      .an-nhien .bg-primary-soft { background: var(--primary-soft); }
      .an-nhien .bg-accent { background: var(--accent); }
      .an-nhien .bg-accent-soft { background: var(--accent-soft); }
      .an-nhien .bg-danger { background: var(--danger); }
      .an-nhien .bg-danger-soft { background: var(--danger-soft); }
      .an-nhien .bg-success { background: var(--success); }
      .an-nhien .bg-success-soft { background: var(--success-soft); }

      .an-nhien .text-ink { color: var(--ink); }
      .an-nhien .text-soft { color: var(--ink-soft); }
      .an-nhien .text-primary { color: var(--primary); }
      .an-nhien .text-accent { color: var(--accent); }
      .an-nhien .text-danger { color: var(--danger); }
      .an-nhien .text-success { color: var(--success); }
      .an-nhien .text-sidebar { color: var(--sidebar-text); }
      .an-nhien .text-sidebar-soft { color: var(--sidebar-text-soft); }
      .an-nhien .text-onprimary { color: #F4F2E8; }

      .an-nhien .border-app { border-color: var(--border); }

      .an-nhien .btn-primary { background: var(--primary); color: #F4F2E8; border: 1px solid var(--primary); }
      .an-nhien .btn-primary:hover { background: var(--primary-deep); }
      .an-nhien .btn-primary:disabled { opacity: 0.5; }
      .an-nhien .btn-outline { background: transparent; color: var(--primary); border: 1px solid var(--primary); }
      .an-nhien .btn-outline:hover { background: var(--primary-soft); }
      .an-nhien .btn-accent { background: var(--accent); color: #FFFDF8; border: 1px solid var(--accent); }
      .an-nhien .btn-accent:hover { filter: brightness(0.94); }
      .an-nhien .btn-ghost { background: transparent; color: var(--ink-soft); }
      .an-nhien .btn-ghost:hover { color: var(--ink); }

      .an-nhien .sidebar-item { border-left: 3px solid transparent; color: var(--sidebar-text-soft); }
      .an-nhien .sidebar-item:hover { background: var(--sidebar-hover); color: var(--sidebar-text); }
      .an-nhien .sidebar-item.active { background: var(--sidebar-hover); border-left: 3px solid var(--accent); color: var(--sidebar-text); }

      .an-nhien .chip { border: 1px solid var(--border); color: var(--ink-soft); background: var(--surface); }
      .an-nhien .chip.selected { border-color: var(--primary); color: var(--primary); background: var(--primary-soft); }

      .an-nhien .tab { color: var(--ink-soft); border-bottom: 2px solid transparent; }
      .an-nhien .tab.active { color: var(--ink); border-bottom: 2px solid var(--accent); }

      .an-nhien input[type="text"], .an-nhien input[type="email"], .an-nhien input[type="password"],
      .an-nhien input[type="date"], .an-nhien textarea, .an-nhien select {
        background: var(--surface); border: 1px solid var(--border); color: var(--ink);
      }
      .an-nhien input:focus, .an-nhien textarea:focus, .an-nhien select:focus {
        outline: 2px solid var(--primary); outline-offset: 1px;
      }

      .an-nhien .fade-in { animation: anFadeIn 0.25s ease; }
      @keyframes anFadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
      @media (prefers-reduced-motion: reduce) { .an-nhien .fade-in { animation: none; } }
    `}</style>
  )
}

/* ---------------------------------------------------------------------- */
/* Mock data                                                                */
/* ---------------------------------------------------------------------- */

const HOTLINE = {
  name: 'Đường dây nóng Ngày Mai',
  phone: '096 306 1414',
  hours: '08:00–20:00 hằng ngày',
}
const EMERGENCY_PHONE = '115'
const DB_KEY = 'an_nhien_db_v1'
const SESSION_KEY = 'an_nhien_session_v1'
const SPECIALTY_TAGS = [
  'Trầm cảm',
  'Lo âu',
  'Căng thẳng',
  'Gia đình',
  'Thanh thiếu niên',
  'Sang chấn',
]
const DEMO_PASSWORD = 'demo123'

const PHQ9_QUESTIONS = [
  'Ít hứng thú hoặc niềm vui khi làm việc',
  'Cảm thấy buồn, chán nản hoặc tuyệt vọng',
  'Khó ngủ, ngủ không sâu giấc, hoặc ngủ quá nhiều',
  'Cảm thấy mệt mỏi hoặc ít năng lượng',
  'Ăn không ngon miệng hoặc ăn quá nhiều',
  'Cảm thấy bản thân tồi tệ, thất bại, hoặc làm người thân thất vọng',
  'Khó tập trung vào việc gì đó, ví dụ đọc báo hoặc xem tivi',
  'Di chuyển/nói chậm chạp bất thường, hoặc ngược lại — bồn chồn hơn bình thường',
  'Có ý nghĩ rằng bản thân sẽ tốt hơn nếu đã chết, hoặc có ý định tự làm đau bản thân',
]
const PHQ9_OPTIONS = ['Không ngày nào', 'Vài ngày', 'Hơn nửa số ngày', 'Gần như mỗi ngày']

function severityFromScore(score) {
  if (score <= 4) return { level: 'Tối thiểu', tags: ['Tự chăm sóc'] }
  if (score <= 9) return { level: 'Nhẹ', tags: ['Căng thẳng'] }
  if (score <= 14) return { level: 'Vừa', tags: ['Lo âu', 'Trầm cảm'] }
  if (score <= 19) return { level: 'Vừa – nặng', tags: ['Trầm cảm', 'Lo âu'] }
  return { level: 'Nặng', tags: ['Trầm cảm', 'Sang chấn'] }
}

/* Liệu trình tham vấn: mặc định 8–12 buổi, gợi ý theo mức độ sàng lọc,
   tâm lý viên có thể điều chỉnh trong khoảng này tuỳ tình trạng thân chủ. */
const MIN_SESSIONS = 8
const MAX_SESSIONS = 12
const DEFAULT_SESSIONS = 8

function suggestedSessions(severityLevel) {
  switch (severityLevel) {
    case 'Nặng':
      return 12
    case 'Vừa – nặng':
      return 11
    case 'Vừa':
      return 10
    case 'Nhẹ':
      return 9
    default:
      return DEFAULT_SESSIONS
  }
}

function planKey(clientId, counselorId) {
  return `${clientId}-${counselorId}`
}

const INITIAL_CLIENTS = [
  { id: 1, name: 'Ngọc Anh', email: 'ngocanh@demo.vn', dob: '1998-05-12', phone: '0901 234 567' },
]

const INITIAL_COUNSELORS = [
  {
    id: 1,
    name: 'ThS. Nguyễn Thảo Vy',
    email: 'thao.vy@annhien.vn',
    specialty: ['Trầm cảm', 'Lo âu'],
    exp: '6 năm kinh nghiệm',
    rating: 4.8,
    bio: 'Chuyên trị liệu CBT cho người trưởng thành gặp trầm cảm và lo âu kéo dài.',
    status: 'approved',
  },
  {
    id: 2,
    name: 'ThS. Trần Minh Khoa',
    email: 'minh.khoa@annhien.vn',
    specialty: ['Căng thẳng', 'Gia đình'],
    exp: '4 năm kinh nghiệm',
    rating: 4.6,
    bio: 'Tập trung quản lý căng thẳng công việc và mâu thuẫn gia đình.',
    status: 'approved',
  },
  {
    id: 3,
    name: 'CN. Lê Bảo Ngọc',
    email: 'bao.ngoc@annhien.vn',
    specialty: ['Thanh thiếu niên', 'Lo âu'],
    exp: '3 năm kinh nghiệm',
    rating: 4.9,
    bio: 'Đồng hành cùng thanh thiếu niên và người trẻ trong giai đoạn chuyển tiếp.',
    status: 'approved',
  },
  {
    id: 4,
    name: 'ThS. Phạm Anh Tuấn',
    email: 'anh.tuan@annhien.vn',
    specialty: ['Trầm cảm', 'Sang chấn'],
    exp: '8 năm kinh nghiệm',
    rating: 4.7,
    bio: 'Chuyên sâu trị liệu sang chấn tâm lý và trầm cảm nặng.',
    status: 'pending',
  },
]

const INITIAL_ACCOUNTS = [
  {
    id: 1,
    email: 'ngocanh@demo.vn',
    password: DEMO_PASSWORD,
    role: 'client',
    profileId: 1,
    name: 'Ngọc Anh',
  },
  {
    id: 2,
    email: 'thao.vy@annhien.vn',
    password: DEMO_PASSWORD,
    role: 'counselor',
    profileId: 1,
    name: 'ThS. Nguyễn Thảo Vy',
  },
  {
    id: 3,
    email: 'minh.khoa@annhien.vn',
    password: DEMO_PASSWORD,
    role: 'counselor',
    profileId: 2,
    name: 'ThS. Trần Minh Khoa',
  },
  {
    id: 4,
    email: 'bao.ngoc@annhien.vn',
    password: DEMO_PASSWORD,
    role: 'counselor',
    profileId: 3,
    name: 'CN. Lê Bảo Ngọc',
  },
  {
    id: 5,
    email: 'anh.tuan@annhien.vn',
    password: DEMO_PASSWORD,
    role: 'counselor',
    profileId: 4,
    name: 'ThS. Phạm Anh Tuấn',
  },
  {
    id: 6,
    email: 'admin@annhien.vn',
    password: 'admin123',
    role: 'admin',
    profileId: null,
    name: 'Quản trị viên',
  },
  {
    id: 7,
    email: 'giamsat@annhien.vn',
    password: DEMO_PASSWORD,
    role: 'supervisor',
    profileId: null,
    name: 'Đỗ Minh Hạnh',
  },
]

const INITIAL_EXERCISES = [
  {
    id: 'ex1',
    title: 'Nhật ký ba cột',
    category: 'Tái cấu trúc nhận thức',
    duration: '10 phút',
    content:
      'Ghi lại: (1) Tình huống, (2) Suy nghĩ tự động, (3) Cảm xúc và mức độ (0–100%). Sau đó viết một suy nghĩ thay thế cân bằng hơn.',
  },
  {
    id: 'ex2',
    title: 'Thở 4-7-8',
    category: 'Thư giãn',
    duration: '5 phút',
    content:
      'Hít vào bằng mũi trong 4 giây, giữ hơi trong 7 giây, thở ra bằng miệng trong 8 giây. Lặp lại 4 chu kỳ.',
  },
  {
    id: 'ex3',
    title: 'Kích hoạt hành vi',
    category: 'Hành vi',
    duration: '20 phút',
    content:
      'Chọn một hoạt động nhỏ từng mang lại niềm vui, lên lịch thực hiện trong hôm nay và ghi lại cảm xúc trước/sau khi làm.',
  },
  {
    id: 'ex4',
    title: 'Nhận diện bóp méo nhận thức',
    category: 'Tái cấu trúc nhận thức',
    duration: '15 phút',
    content:
      'Xem lại một suy nghĩ tiêu cực gần đây và đối chiếu với các kiểu bóp méo nhận thức phổ biến (khái quát hoá quá mức, tư duy tất-cả-hoặc-không...).',
  },
  {
    id: 'ex5',
    title: 'Thang đo lo âu và bằng chứng',
    category: 'Lo âu',
    duration: '10 phút',
    content:
      'Viết ra nỗi lo, đánh giá xác suất thực tế xảy ra (0–100%), liệt kê bằng chứng ủng hộ và phản bác.',
  },
]

const INITIAL_MOOD_LOGS = {
  1: [
    { id: 1, date: '12/08', score: 3, note: '' },
    { id: 2, date: '15/08', score: 2, note: 'Áp lực deadline' },
    { id: 3, date: '19/08', score: 3, note: '' },
    { id: 4, date: '24/08', score: 4, note: 'Đi dạo buổi tối' },
    { id: 5, date: '29/08', score: 3, note: '' },
  ],
}

const MOOD_SCALE = [
  { v: 1, label: 'Rất tệ' },
  { v: 2, label: 'Tệ' },
  { v: 3, label: 'Bình thường' },
  { v: 4, label: 'Tốt' },
  { v: 5, label: 'Rất tốt' },
]

function upcomingSlots(n = 4) {
  const days = []
  const today = new Date()
  for (let i = 1; i <= n; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() + i)
    days.push(`${d.getDate()}/${d.getMonth() + 1}`)
  }
  const times = ['09:00', '15:00']
  const slots = []
  days.forEach((d) => times.forEach((t) => slots.push(`${d} · ${t}`)))
  return slots
}
const SLOTS = upcomingSlots()

function aiReplyTo(text) {
  const t = text.toLowerCase()
  if (t.includes('lo') || t.includes('hồi hộp')) {
    return 'Nghe có vẻ bạn đang lo lắng. Thử bài thở 4-7-8 trong 1 phút: hít vào 4 giây, giữ 7 giây, thở ra 8 giây. Bạn có muốn mình gợi ý thêm một bài tập CBT cho việc này không?'
  }
  if (t.includes('buồn') || t.includes('chán') || t.includes('mệt')) {
    return "Cảm ơn bạn đã chia sẻ. Đôi khi một hoạt động nhỏ mang lại niềm vui có thể giúp ích — đây gọi là 'kích hoạt hành vi'. Bạn có muốn thử ghi lại một việc nhỏ có thể làm hôm nay không?"
  }
  if (t.includes('cảm ơn')) {
    return 'Rất vui vì có thể đồng hành cùng bạn. Bạn có thể quay lại đây bất cứ lúc nào giữa các buổi tư vấn.'
  }
  return 'Mình đang lắng nghe. Bạn có thể mô tả rõ hơn suy nghĩ hoặc tình huống đang khiến bạn bận tâm không? Việc gọi tên nó ra là bước đầu của tái cấu trúc nhận thức.'
}

/* ---------------------------------------------------------------------- */
/* Small shared UI                                                         */
/* ---------------------------------------------------------------------- */

function Badge({ tone = 'primary', children }) {
  const map = {
    primary: 'bg-primary-soft text-primary',
    accent: 'bg-accent-soft text-accent',
    danger: 'bg-danger-soft text-danger',
    success: 'bg-success-soft text-success',
  }
  return <span className={`text-xs px-2 py-1 rounded ${map[tone]}`}>{children}</span>
}

function SectionHeading({ eyebrow, title, action }) {
  return (
    <div className="flex items-end justify-between mb-5 gap-3 flex-wrap">
      <div>
        {eyebrow && <div className="text-sm text-soft mb-1">{eyebrow}</div>}
        <h2 className="serif text-2xl text-ink">{title}</h2>
      </div>
      {action}
    </div>
  )
}

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-surface border border-app rounded-lg p-5">
      <div className="serif text-3xl text-ink">{value}</div>
      <div className="text-sm text-soft mt-1">{label}</div>
      {sub && <div className="text-xs text-soft mt-2">{sub}</div>}
    </div>
  )
}

function EmptyState({ text }) {
  return (
    <div className="border border-dashed border-app rounded-lg p-8 text-center text-soft text-sm">
      {text}
    </div>
  )
}

function CrisisBanner() {
  return (
    <div className="bg-danger-soft border border-app rounded-lg p-4 flex gap-3 items-start">
      <AlertTriangle size={18} className="text-danger shrink-0 mt-0.5" />
      <div className="text-sm text-ink">
        <div className="font-medium mb-1">Nếu bạn đang gặp nguy hiểm ngay lúc này</div>
        <div className="text-soft">
          Gọi cấp cứu <span className="text-ink font-medium">{EMERGENCY_PHONE}</span> hoặc{' '}
          {HOTLINE.name}: <span className="text-ink font-medium">{HOTLINE.phone}</span> (
          {HOTLINE.hours}). Một tâm lý viên trực đã được thông báo về kết quả sàng lọc của bạn.
        </div>
      </div>
    </div>
  )
}

function LoadingScreen() {
  return (
    <div className="an-nhien min-h-screen bg-app text-ink flex items-center justify-center">
      <ThemeStyles />
      <div className="text-sm text-soft">Đang tải dữ liệu...</div>
    </div>
  )
}

/* ---------------------------------------------------------------------- */
/* Auth screen (login + register)                                          */
/* ---------------------------------------------------------------------- */

function AuthScreen({ accounts, onLogin, onRegisterClient, onRegisterCounselor }) {
  const [mode, setMode] = useState('login') // login | register
  const [regRole, setRegRole] = useState('client')
  const [error, setError] = useState('')

  // login fields
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // register fields
  const [name, setName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [dob, setDob] = useState('')
  const [phone, setPhone] = useState('')
  const [exp, setExp] = useState('')
  const [bio, setBio] = useState('')
  const [specialty, setSpecialty] = useState([])

  function handleLogin(e) {
    e?.preventDefault()
    const acc = accounts.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password,
    )
    if (!acc) {
      setError('Email hoặc mật khẩu không đúng.')
      return
    }
    setError('')
    onLogin(acc)
  }

  function quickLogin(demoEmail) {
    const acc = accounts.find((a) => a.email === demoEmail)
    if (acc) onLogin(acc)
  }

  function handleRegister(e) {
    e.preventDefault()
    if (!name.trim() || !regEmail.trim() || !regPassword.trim()) {
      setError('Vui lòng điền đầy đủ thông tin bắt buộc.')
      return
    }
    if (accounts.some((a) => a.email.toLowerCase() === regEmail.trim().toLowerCase())) {
      setError('Email đã được sử dụng.')
      return
    }
    setError('')
    if (regRole === 'client') {
      onRegisterClient({
        name: name.trim(),
        email: regEmail.trim(),
        password: regPassword,
        dob,
        phone,
      })
    } else {
      onRegisterCounselor({
        name: name.trim(),
        email: regEmail.trim(),
        password: regPassword,
        exp,
        bio,
        specialty,
      })
    }
  }

  function toggleSpecialty(tag) {
    setSpecialty((s) => (s.includes(tag) ? s.filter((x) => x !== tag) : [...s, tag]))
  }

  return (
    <div className="an-nhien min-h-screen bg-app text-ink">
      <ThemeStyles />
      <div className="max-w-5xl mx-auto px-6 py-14 grid md:grid-cols-2 gap-14 items-start">
        <div className="hidden md:block pt-10">
          <div className="text-sm text-accent mb-4">
            Tư vấn tâm lý theo liệu pháp Nhận thức – Hành vi
          </div>
          <h1 className="serif text-5xl leading-tight text-ink mb-6">An Nhiên</h1>
          <p className="text-lg text-soft leading-relaxed max-w-sm mb-8">
            Sàng lọc bằng AI, ghép nối đúng tâm lý viên, và đồng hành cùng bạn qua từng bài tập CBT
            — trong một không gian riêng tư và an toàn.
          </p>
          <svg viewBox="0 0 300 300" className="w-56 h-auto" aria-hidden="true">
            <circle cx="150" cy="150" r="120" fill="var(--primary-soft)" />
            <circle cx="205" cy="95" r="42" fill="var(--accent-soft)" />
            <circle cx="150" cy="150" r="30" fill="var(--primary)" />
          </svg>
        </div>

        <div>
          <div className="flex gap-6 mb-6 border-b border-app">
            <button
              onClick={() => {
                setMode('login')
                setError('')
              }}
              className={`tab pb-3 text-sm font-medium flex items-center gap-1.5 ${mode === 'login' ? 'active' : ''}`}
            >
              <LogIn size={15} /> Đăng nhập
            </button>
            <button
              onClick={() => {
                setMode('register')
                setError('')
              }}
              className={`tab pb-3 text-sm font-medium flex items-center gap-1.5 ${mode === 'register' ? 'active' : ''}`}
            >
              <UserPlus size={15} /> Đăng ký
            </button>
          </div>

          {error && (
            <div className="bg-danger-soft text-danger text-sm rounded-md px-3 py-2 mb-4">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-3 max-w-sm">
              <div>
                <label className="text-xs text-soft mb-1 block">Email</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md pl-9 pr-3 py-2 text-sm"
                    placeholder="ban@vidu.vn"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-soft mb-1 block">Mật khẩu</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md pl-9 pr-3 py-2 text-sm"
                    placeholder="••••••••"
                  />
                </div>
              </div>
              <button type="submit" className="btn-primary rounded-md px-4 py-2.5 text-sm w-full">
                Đăng nhập
              </button>

              <div className="pt-4 mt-4 border-t border-app">
                <div className="text-xs text-soft mb-2">
                  Hoặc dùng tài khoản demo có sẵn (mật khẩu: {DEMO_PASSWORD}):
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => quickLogin('ngocanh@demo.vn')}
                    className="chip rounded-md px-3 py-1.5 text-xs"
                  >
                    Thân chủ
                  </button>
                  <button
                    type="button"
                    onClick={() => quickLogin('thao.vy@annhien.vn')}
                    className="chip rounded-md px-3 py-1.5 text-xs"
                  >
                    Tâm lý viên
                  </button>
                  <button
                    type="button"
                    onClick={() => quickLogin('admin@annhien.vn')}
                    className="chip rounded-md px-3 py-1.5 text-xs"
                  >
                    Quản trị viên
                  </button>
                  <button
                    type="button"
                    onClick={() => quickLogin('giamsat@annhien.vn')}
                    className="chip rounded-md px-3 py-1.5 text-xs"
                  >
                    Giám sát viên
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3 max-w-sm">
              <div className="flex gap-2 mb-1">
                <button
                  type="button"
                  onClick={() => setRegRole('client')}
                  className={`chip flex-1 rounded-md px-3 py-2 text-sm ${regRole === 'client' ? 'selected' : ''}`}
                >
                  Tôi là thân chủ
                </button>
                <button
                  type="button"
                  onClick={() => setRegRole('counselor')}
                  className={`chip flex-1 rounded-md px-3 py-2 text-sm ${regRole === 'counselor' ? 'selected' : ''}`}
                >
                  Tôi là tâm lý viên
                </button>
              </div>

              <div>
                <label className="text-xs text-soft mb-1 block">Họ và tên</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-soft mb-1 block">Email</label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-soft mb-1 block">Mật khẩu</label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full rounded-md px-3 py-2 text-sm"
                />
              </div>

              {regRole === 'client' ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-soft mb-1 block">Ngày sinh</label>
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-soft mb-1 block">Số điện thoại</label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-xs text-soft mb-1 block">Số năm kinh nghiệm</label>
                    <input
                      type="text"
                      value={exp}
                      onChange={(e) => setExp(e.target.value)}
                      placeholder="vd: 5 năm kinh nghiệm"
                      className="w-full rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-soft mb-1 block">Chuyên môn</label>
                    <div className="flex flex-wrap gap-1.5">
                      {SPECIALTY_TAGS.map((tag) => (
                        <button
                          type="button"
                          key={tag}
                          onClick={() => toggleSpecialty(tag)}
                          className={`chip rounded-md px-2.5 py-1 text-xs ${specialty.includes(tag) ? 'selected' : ''}`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-soft mb-1 block">Giới thiệu ngắn</label>
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      rows={2}
                      className="w-full rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="text-xs text-soft">
                    Hồ sơ của bạn sẽ cần quản trị viên duyệt trước khi hiển thị công khai cho thân
                    chủ.
                  </div>
                </>
              )}

              <button type="submit" className="btn-primary rounded-md px-4 py-2.5 text-sm w-full">
                Tạo tài khoản
              </button>
            </form>
          )}
        </div>
      </div>
      <div className="border-t border-app">
        <div className="max-w-5xl mx-auto px-6 py-4 text-xs text-soft flex items-center justify-between flex-wrap gap-2">
          <span className="flex items-center gap-2">
            <Phone size={14} /> Cần hỗ trợ khẩn cấp? Gọi {EMERGENCY_PHONE} hoặc {HOTLINE.name}:{' '}
            {HOTLINE.phone}
          </span>
          <span>Hồ sơ tài khoản được lưu lại cho lần truy cập sau.</span>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------------- */
/* Sidebar / shell                                                         */
/* ---------------------------------------------------------------------- */

const NAV = {
  client: [
    { id: 'dashboard', label: 'Tổng quan', icon: Home },
    { id: 'screening', label: 'Sàng lọc AI', icon: ClipboardList },
    { id: 'match', label: 'Tìm tâm lý viên', icon: Sparkles },
    { id: 'appointments', label: 'Lịch hẹn', icon: CalendarDays },
    { id: 'chat', label: 'Trò chuyện', icon: MessageCircle },
    { id: 'mood', label: 'Nhật ký cảm xúc', icon: HeartPulse },
    { id: 'exercises', label: 'Bài tập CBT', icon: BookOpen },
  ],
  counselor: [
    { id: 'dashboard', label: 'Tổng quan', icon: Home },
    { id: 'schedule', label: 'Lịch làm việc', icon: CalendarDays },
    { id: 'clients', label: 'Thân chủ', icon: Users },
    { id: 'chat', label: 'Trò chuyện', icon: MessageCircle },
    { id: 'assign', label: 'Giao bài tập CBT', icon: BookOpen },
    { id: 'notes', label: 'Ghi chú ca', icon: NotebookPen },
  ],
  admin: [
    { id: 'dashboard', label: 'Tổng quan', icon: Home },
    { id: 'approvals', label: 'Duyệt hồ sơ', icon: UserCheck },
    { id: 'users', label: 'Người dùng', icon: Users },
    { id: 'alerts', label: 'Cảnh báo', icon: ShieldAlert },
    { id: 'library', label: 'Kho bài tập', icon: Library },
    { id: 'reports', label: 'Thống kê', icon: BarChart3 },
  ],
  supervisor: [
    { id: 'dashboard', label: 'Tổng quan', icon: Home },
    { id: 'monitor', label: 'Giám sát trò chuyện', icon: Eye },
    { id: 'alerts', label: 'Cảnh báo', icon: ShieldAlert },
  ],
}

const ROLE_LABEL = {
  client: 'Thân chủ',
  counselor: 'Tâm lý viên',
  admin: 'Quản trị viên',
  supervisor: 'Giám sát viên',
}

function Sidebar({ session, view, setView, onLogout }) {
  return (
    <div className="bg-sidebar w-64 shrink-0 min-h-screen flex flex-col">
      <div className="px-5 py-6">
        <div className="serif text-xl text-sidebar">An Nhiên</div>
        <div className="text-xs text-sidebar-soft mt-1">{session.name}</div>
        <div className="text-xs text-sidebar-soft">{ROLE_LABEL[session.role]}</div>
      </div>
      <nav className="flex-1 px-2 space-y-0.5">
        {NAV[session.role].map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            className={`sidebar-item w-full flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-r-md transition-colors ${view === item.id ? 'active' : ''}`}
          >
            <item.icon size={17} />
            {item.label}
          </button>
        ))}
      </nav>
      <div className="px-2 pb-4 pt-2 border-t border-white/10">
        <button
          onClick={onLogout}
          className="sidebar-item w-full flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-r-md"
        >
          <LogOut size={17} /> Đăng xuất
        </button>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------------- */
/* Client views                                                            */
/* ---------------------------------------------------------------------- */

function ClientDashboard({ state, session, setView }) {
  const clientId = session.profileId
  const screeningResult = state.screeningResults[clientId] ?? null
  const moodLogs = state.moodLogs[clientId] ?? []
  const exercisesAssigned = state.exercisesAssigned.filter((e) => e.clientId === clientId)
  const appointments = state.appointments.filter((a) => a.clientId === clientId)
  const nextAppt = appointments.find((a) => a.status !== 'hoan_thanh' && a.status !== 'tu_choi')
  const pendingExercises = exercisesAssigned.filter((e) => e.status === 'todo')
  const lastMood = moodLogs[moodLogs.length - 1]

  return (
    <div className="fade-in space-y-6">
      <SectionHeading eyebrow="Chào bạn" title={`Xin chào, ${session.name}`} />

      {!screeningResult && (
        <div className="bg-primary-soft border border-app rounded-lg p-5 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="font-medium text-ink mb-1">Bạn chưa làm bài sàng lọc tâm lý</div>
            <div className="text-sm text-soft">
              Chỉ mất khoảng 5 phút để hệ thống hiểu bạn hơn và gợi ý tâm lý viên phù hợp.
            </div>
          </div>
          <button
            onClick={() => setView('screening')}
            className="btn-primary rounded-md px-4 py-2 text-sm"
          >
            Bắt đầu sàng lọc
          </button>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-4">
        <StatCard
          label="Mức độ sàng lọc gần nhất"
          value={screeningResult ? screeningResult.severity.level : '—'}
          sub={screeningResult ? `Điểm PHQ-9: ${screeningResult.score}/27` : 'Chưa thực hiện'}
        />
        <StatCard
          label="Cảm xúc gần nhất"
          value={lastMood ? MOOD_SCALE.find((m) => m.v === lastMood.score)?.label : '—'}
          sub={lastMood ? `Ghi nhận ${lastMood.date}` : 'Chưa có nhật ký'}
        />
        <StatCard
          label="Bài tập CBT đang chờ"
          value={pendingExercises.length}
          sub={`${exercisesAssigned.length - pendingExercises.length} đã hoàn thành`}
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-surface border border-app rounded-lg p-5">
          <div className="font-medium text-ink mb-3">Lịch hẹn sắp tới</div>
          {nextAppt ? (
            <div className="text-sm">
              <div className="text-ink">{nextAppt.counselorName}</div>
              <div className="text-soft">{nextAppt.slot}</div>
              <Badge tone={nextAppt.status === 'xac_nhan' ? 'success' : 'accent'}>
                {nextAppt.status === 'cho_xac_nhan'
                  ? 'Chờ xác nhận'
                  : nextAppt.status === 'xac_nhan'
                    ? 'Đã xác nhận'
                    : 'Đã từ chối'}
              </Badge>
            </div>
          ) : (
            <EmptyState text="Chưa có lịch hẹn nào. Tìm tâm lý viên phù hợp để đặt lịch." />
          )}
        </div>
        <div className="bg-surface border border-app rounded-lg p-5">
          <div className="font-medium text-ink mb-3">Bài tập CBT gần đây</div>
          {exercisesAssigned.length ? (
            <ul className="text-sm space-y-2">
              {exercisesAssigned.slice(0, 3).map((e) => {
                const ex = state.exerciseLibrary.find((x) => x.id === e.exerciseId)
                return (
                  <li key={e.id} className="flex items-center justify-between">
                    <span className="text-ink">{ex?.title}</span>
                    <Badge tone={e.status === 'done' ? 'success' : 'accent'}>
                      {e.status === 'done' ? 'Hoàn thành' : 'Chưa làm'}
                    </Badge>
                  </li>
                )
              })}
            </ul>
          ) : (
            <EmptyState text="Tâm lý viên chưa giao bài tập nào." />
          )}
        </div>
      </div>
    </div>
  )
}

function ScreeningFlow({ state, actions, session, setView }) {
  const clientId = session.profileId
  const existing = state.screeningResults[clientId] ?? null
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState(Array(PHQ9_QUESTIONS.length).fill(null))
  const [done, setDone] = useState(false)

  const canNext = answers[step] !== null
  const score = useMemo(() => answers.reduce((a, b) => a + (b ?? 0), 0), [answers])
  const severity = useMemo(() => severityFromScore(score), [score])
  const riskFlag = (answers[8] ?? 0) >= 1

  function submit() {
    const result = { score, severity, riskFlag, date: 'hôm nay' }
    actions.setScreeningResult(clientId, result)
    if (riskFlag) actions.addRiskAlert(clientId, session.name)
    setDone(true)
  }

  if (existing && !done) {
    return (
      <div className="fade-in space-y-5">
        <SectionHeading title="Sàng lọc tâm lý ban đầu" />
        <div className="bg-surface border border-app rounded-lg p-6">
          <div className="text-sm text-soft mb-2">Kết quả gần nhất của bạn</div>
          <div className="serif text-3xl text-ink mb-1">{existing.severity.level}</div>
          <div className="text-sm text-soft mb-4">
            Điểm PHQ-9: {existing.score}/27 — đây không phải là chẩn đoán y khoa.
          </div>
          {existing.riskFlag && (
            <div className="mb-4">
              <CrisisBanner />
            </div>
          )}
          <button
            onClick={() => {
              setDone(false)
              setStep(0)
              setAnswers(Array(PHQ9_QUESTIONS.length).fill(null))
            }}
            className="btn-outline rounded-md px-4 py-2 text-sm"
          >
            Làm lại bài sàng lọc
          </button>
        </div>
      </div>
    )
  }

  if (done) {
    return (
      <div className="fade-in space-y-5 max-w-xl">
        <SectionHeading title="Kết quả sàng lọc" />
        {riskFlag && <CrisisBanner />}
        <div className="bg-surface border border-app rounded-lg p-6">
          <div className="text-sm text-soft mb-2">Mức độ ước tính</div>
          <div className="serif text-4xl text-ink mb-2">{severity.level}</div>
          <div className="text-sm text-soft mb-4">
            Điểm PHQ-9: {score}/27. Đây là một công cụ sàng lọc, không thay thế chẩn đoán từ chuyên
            gia.
          </div>
          <div className="flex gap-2 flex-wrap mb-5">
            {severity.tags.map((t) => (
              <Badge key={t} tone="primary">
                {t}
              </Badge>
            ))}
          </div>
          <button
            onClick={() => setView('match')}
            className="btn-primary rounded-md px-4 py-2 text-sm w-full"
          >
            Xem tâm lý viên phù hợp
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fade-in max-w-xl space-y-5">
      <SectionHeading
        title="Sàng lọc tâm lý ban đầu"
        eyebrow={`Câu ${step + 1}/${PHQ9_QUESTIONS.length}`}
      />
      <div className="h-1.5 bg-surface-soft rounded-full overflow-hidden">
        <div
          className="h-full bg-primary"
          style={{ width: `${((step + 1) / PHQ9_QUESTIONS.length) * 100}%` }}
        />
      </div>
      <div className="bg-surface border border-app rounded-lg p-6">
        <div className="text-xs text-soft mb-2">Trong 2 tuần qua, bạn có gặp phải:</div>
        <div className="text-lg text-ink mb-5">{PHQ9_QUESTIONS[step]}</div>
        <div className="space-y-2">
          {PHQ9_OPTIONS.map((opt, i) => (
            <button
              key={opt}
              onClick={() => {
                const next = [...answers]
                next[step] = i
                setAnswers(next)
              }}
              className={`chip w-full text-left rounded-md px-4 py-2.5 text-sm ${answers[step] === i ? 'selected' : ''}`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-between">
        <button
          disabled={step === 0}
          onClick={() => setStep(step - 1)}
          className="btn-ghost text-sm px-3 py-2 disabled:opacity-40"
        >
          Quay lại
        </button>
        {step < PHQ9_QUESTIONS.length - 1 ? (
          <button
            disabled={!canNext}
            onClick={() => setStep(step + 1)}
            className="btn-primary rounded-md px-4 py-2 text-sm disabled:opacity-40"
          >
            Tiếp tục
          </button>
        ) : (
          <button
            disabled={!canNext}
            onClick={submit}
            className="btn-primary rounded-md px-4 py-2 text-sm disabled:opacity-40"
          >
            Hoàn tất & xem kết quả
          </button>
        )}
      </div>
    </div>
  )
}

function CounselorFinder({ state, actions, session, setView }) {
  const clientId = session.profileId
  const [bookingId, setBookingId] = useState(null)
  const myAppointments = state.appointments.filter((a) => a.clientId === clientId)
  const bookedIds = useMemo(
    () => new Set(myAppointments.map((a) => a.counselorId)),
    [myAppointments],
  )
  const approved = state.counselors.filter((c) => c.status === 'approved')
  const screeningResult = state.screeningResults[clientId] ?? null
  const tags = screeningResult?.severity.tags ?? []

  const ranked = useMemo(() => {
    return approved
      .map((c) => {
        const overlap = c.specialty.filter((s) => tags.includes(s)).length
        const match = Math.min(98, 62 + overlap * 16 + (c.rating - 4.5) * 10)
        return { ...c, match: Math.round(match) }
      })
      .sort((a, b) => b.match - a.match)
  }, [approved, tags])

  function book(counselor, slot) {
    actions.addAppointment(clientId, session.name, counselor, slot)
    setBookingId(null)
  }

  return (
    <div className="fade-in space-y-5">
      <SectionHeading
        title="Tâm lý viên phù hợp với bạn"
        eyebrow={
          screeningResult
            ? 'Gợi ý dựa trên kết quả sàng lọc AI'
            : 'Chưa có kết quả sàng lọc — đang hiển thị danh sách chung'
        }
        action={
          !screeningResult && (
            <button
              onClick={() => setView('screening')}
              className="btn-outline rounded-md px-3 py-1.5 text-sm"
            >
              Làm sàng lọc trước
            </button>
          )
        }
      />
      <div className="space-y-4">
        {ranked.map((c) => (
          <div key={c.id} className="bg-surface border border-app rounded-lg p-5">
            <div className="flex justify-between gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-ink">{c.name}</span>
                  <span className="flex items-center gap-1 text-xs text-soft">
                    <Star size={12} className="text-accent" fill="currentColor" /> {c.rating}
                  </span>
                </div>
                <div className="text-xs text-soft mb-2">{c.exp}</div>
                <p className="text-sm text-soft max-w-md mb-2">{c.bio}</p>
                <div className="flex gap-1.5 flex-wrap">
                  {c.specialty.map((s) => (
                    <Badge key={s} tone="primary">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="text-right shrink-0">
                {screeningResult && (
                  <div className="text-sm text-accent font-medium mb-2">Phù hợp {c.match}%</div>
                )}
                {bookedIds.has(c.id) ? (
                  <Badge tone="success">Đã đặt lịch</Badge>
                ) : (
                  <button
                    onClick={() => setBookingId(bookingId === c.id ? null : c.id)}
                    className="btn-primary rounded-md px-4 py-2 text-sm"
                  >
                    Đặt lịch
                  </button>
                )}
              </div>
            </div>
            {bookingId === c.id && (
              <div className="mt-4 pt-4 border-t border-app">
                <div className="text-sm text-soft mb-2">Chọn một khung giờ:</div>
                <div className="flex flex-wrap gap-2">
                  {SLOTS.map((s) => (
                    <button
                      key={s}
                      onClick={() => book(c, s)}
                      className="chip rounded-md px-3 py-1.5 text-sm flex items-center gap-1.5"
                    >
                      <Clock size={13} /> {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function AppointmentsView({ state, actions, session }) {
  const clientId = session.profileId
  const myAppointments = state.appointments.filter((a) => a.clientId === clientId)
  const statusMap = {
    cho_xac_nhan: { label: 'Chờ xác nhận', tone: 'accent' },
    xac_nhan: { label: 'Đã xác nhận', tone: 'success' },
    tu_choi: { label: 'Đã từ chối', tone: 'danger' },
    hoan_thanh: { label: 'Hoàn thành', tone: 'primary' },
  }
  const [reviewing, setReviewing] = useState(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')

  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Lịch hẹn của bạn" />
      {myAppointments.length === 0 && <EmptyState text="Bạn chưa có lịch hẹn nào." />}
      {myAppointments.map((a) => (
        <div key={a.id} className="bg-surface border border-app rounded-lg p-5">
          <div className="flex justify-between items-start flex-wrap gap-3">
            <div>
              <div className="font-medium text-ink">{a.counselorName}</div>
              <div className="text-sm text-soft flex items-center gap-1.5 mt-1">
                <CalendarDays size={14} /> {a.slot}
              </div>
            </div>
            <Badge tone={statusMap[a.status].tone}>{statusMap[a.status].label}</Badge>
          </div>
          {a.status === 'hoan_thanh' && !a.reviewed && (
            <div className="mt-4 pt-4 border-t border-app">
              {reviewing === a.id ? (
                <div className="space-y-3 max-w-sm">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => setRating(n)}>
                        <Star
                          size={20}
                          className={n <= rating ? 'text-accent' : 'text-soft'}
                          fill={n <= rating ? 'currentColor' : 'none'}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={2}
                    placeholder="Cảm nhận của bạn về buổi tư vấn..."
                    className="w-full rounded-md px-3 py-2 text-sm"
                  />
                  <button
                    onClick={() => {
                      actions.submitReview(a.id, rating, comment)
                      setReviewing(null)
                      setComment('')
                    }}
                    className="btn-primary rounded-md px-4 py-2 text-sm"
                  >
                    Gửi đánh giá
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setReviewing(a.id)}
                  className="btn-outline rounded-md px-4 py-2 text-sm"
                >
                  Đánh giá buổi tư vấn
                </button>
              )}
            </div>
          )}
          {a.reviewed && (
            <div className="mt-3 text-sm text-soft">
              Bạn đã đánh giá {a.rating}/5 sao. Cảm ơn bạn!
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function ChatPanel({ threadLabel, messages, onSend, subtitle, viewerRole }) {
  const [text, setText] = useState('')
  return (
    <div className="bg-surface border border-app rounded-lg flex flex-col h-[560px]">
      <div className="px-5 py-4 border-b border-app">
        <div className="font-medium text-ink">{threadLabel}</div>
        {subtitle && <div className="text-xs text-soft">{subtitle}</div>}
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-sm text-soft">Chưa có tin nhắn. Hãy bắt đầu cuộc trò chuyện.</div>
        )}
        {messages.map((m, i) => {
          const mine = m.sender === viewerRole
          return (
            <div key={i} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[75%] rounded-lg px-3.5 py-2 text-sm ${mine ? 'bg-primary text-onprimary' : 'bg-surface-soft text-ink'}`}
              >
                {m.text}
              </div>
            </div>
          )
        })}
      </div>
      <div className="p-3 border-t border-app flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && text.trim()) {
              onSend(text)
              setText('')
            }
          }}
          placeholder="Nhập tin nhắn..."
          className="flex-1 rounded-md px-3 py-2 text-sm"
        />
        <button
          onClick={() => {
            if (text.trim()) {
              onSend(text)
              setText('')
            }
          }}
          className="btn-primary rounded-md px-3.5"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}

function ClientChatView({ state, actions, session }) {
  const clientId = session.profileId
  const bookedCounselors = useMemo(() => {
    const ids = [
      ...new Set(
        state.appointments.filter((a) => a.clientId === clientId).map((a) => a.counselorId),
      ),
    ]
    return state.counselors.filter((c) => ids.includes(c.id))
  }, [state.appointments, state.counselors, clientId])

  const aiThread = `ai-${clientId}`
  const [thread, setThread] = useState(aiThread)
  const tabs = [
    { id: aiThread, label: 'Chatbot CBT' },
    ...bookedCounselors.map((c) => ({ id: `${clientId}-${c.id}`, label: c.name })),
  ]

  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Trò chuyện" />
      <div className="flex gap-2 flex-wrap">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setThread(t.id)}
            className={`chip rounded-md px-3 py-1.5 text-sm ${thread === t.id ? 'selected' : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {thread === aiThread ? (
        <ChatPanel
          threadLabel="Chatbot hỗ trợ CBT"
          subtitle="Hỗ trợ tự động, không thay thế tâm lý viên"
          messages={state.messages[aiThread] ?? []}
          viewerRole="client"
          onSend={(text) => actions.sendMessage(aiThread, text, 'client')}
        />
      ) : (
        <ChatPanel
          threadLabel={bookedCounselors.find((c) => `${clientId}-${c.id}` === thread)?.name}
          subtitle="Trò chuyện trực tiếp với tâm lý viên của bạn"
          messages={state.messages[thread] ?? []}
          viewerRole="client"
          onSend={(text) => actions.sendMessage(thread, text, 'client')}
        />
      )}
    </div>
  )
}

function MoodJournalView({ state, actions, session }) {
  const clientId = session.profileId
  const moodLogs = state.moodLogs[clientId] ?? []
  const [score, setScore] = useState(3)
  const [note, setNote] = useState('')
  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Nhật ký cảm xúc" />
      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="text-sm text-soft mb-3">Hôm nay bạn cảm thấy thế nào?</div>
        <div className="flex gap-2 flex-wrap mb-4">
          {MOOD_SCALE.map((m) => (
            <button
              key={m.v}
              onClick={() => setScore(m.v)}
              className={`chip rounded-md px-3.5 py-2 text-sm ${score === m.v ? 'selected' : ''}`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="Ghi chú thêm (không bắt buộc)"
          className="w-full rounded-md px-3 py-2 text-sm mb-3"
        />
        <button
          onClick={() => {
            actions.addMoodLog(clientId, score, note)
            setNote('')
          }}
          className="btn-primary rounded-md px-4 py-2 text-sm"
        >
          Lưu nhật ký
        </button>
      </div>

      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-4">Xu hướng cảm xúc</div>
        {moodLogs.length === 0 ? (
          <EmptyState text="Chưa có dữ liệu để hiển thị." />
        ) : (
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <LineChart data={moodLogs}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--ink-soft)' }} />
                <YAxis domain={[1, 5]} tick={{ fontSize: 12, fill: 'var(--ink-soft)' }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    fontSize: 13,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-3">Lịch sử</div>
        {moodLogs.length === 0 ? (
          <EmptyState text="Chưa có nhật ký nào." />
        ) : (
          <ul className="text-sm divide-y divide-app">
            {[...moodLogs].reverse().map((m) => (
              <li key={m.id} className="py-2.5 flex justify-between">
                <span className="text-soft">{m.date}</span>
                <span className="text-ink">
                  {MOOD_SCALE.find((s) => s.v === m.score)?.label}
                  {m.note ? ` — ${m.note}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function ExercisesClientView({ state, actions, session }) {
  const clientId = session.profileId
  const assigned = state.exercisesAssigned.filter((e) => e.clientId === clientId)
  const [openId, setOpenId] = useState(null)
  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Bài tập CBT được giao" />
      {assigned.length === 0 && <EmptyState text="Tâm lý viên chưa giao bài tập nào cho bạn." />}
      {assigned.map((a) => {
        const ex = state.exerciseLibrary.find((x) => x.id === a.exerciseId)
        if (!ex) return null
        return (
          <div key={a.id} className="bg-surface border border-app rounded-lg p-5">
            <div className="flex justify-between items-start gap-3 flex-wrap">
              <div>
                <div className="font-medium text-ink">{ex.title}</div>
                <div className="text-xs text-soft mt-1">
                  {ex.category} · {ex.duration}
                </div>
              </div>
              <Badge tone={a.status === 'done' ? 'success' : 'accent'}>
                {a.status === 'done' ? 'Hoàn thành' : 'Chưa làm'}
              </Badge>
            </div>
            <button
              onClick={() => setOpenId(openId === a.id ? null : a.id)}
              className="text-sm text-primary mt-3"
            >
              {openId === a.id ? 'Ẩn chi tiết' : 'Xem chi tiết'}
            </button>
            {openId === a.id && (
              <div className="mt-3 pt-3 border-t border-app text-sm text-soft space-y-3">
                <p>{ex.content}</p>
                {a.status !== 'done' && (
                  <button
                    onClick={() => actions.completeExercise(a.id)}
                    className="btn-primary rounded-md px-4 py-2 text-sm"
                  >
                    Đánh dấu hoàn thành
                  </button>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

/* ---------------------------------------------------------------------- */
/* Counselor views                                                         */
/* ---------------------------------------------------------------------- */

function useCounselorClients(state, counselorId) {
  return useMemo(() => {
    const ids = [
      ...new Set(
        state.appointments.filter((a) => a.counselorId === counselorId).map((a) => a.clientId),
      ),
    ]
    return ids.map((id) => state.clients.find((c) => c.id === id)).filter(Boolean)
  }, [state.appointments, state.clients, counselorId])
}

function CounselorDashboard({ state, session, setView }) {
  const counselorId = session.profileId
  const myProfile = state.counselors.find((c) => c.id === counselorId)
  const myAppts = state.appointments.filter((a) => a.counselorId === counselorId)
  const pending = myAppts.filter((a) => a.status === 'cho_xac_nhan')
  const myClients = useCounselorClients(state, counselorId)
  const myClientIds = new Set(myClients.map((c) => c.id))
  const myAlerts = state.riskAlerts.filter((a) => a.status === 'moi' && myClientIds.has(a.clientId))

  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Tổng quan" eyebrow="Xin chào" />
      {myProfile?.status === 'pending' && (
        <div className="bg-accent-soft border border-app rounded-lg p-4 text-sm text-ink">
          Hồ sơ của bạn đang chờ quản trị viên duyệt. Bạn sẽ chưa hiển thị trong danh sách gợi ý cho
          thân chủ cho đến khi được duyệt.
        </div>
      )}
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label="Lịch hẹn" value={myAppts.length} />
        <StatCard label="Yêu cầu chờ duyệt" value={pending.length} />
        <StatCard label="Cảnh báo nguy cơ mới" value={myAlerts.length} />
      </div>
      {myAlerts.length > 0 && (
        <div className="bg-danger-soft border border-app rounded-lg p-5">
          <div className="flex items-center gap-2 font-medium text-ink mb-2">
            <ShieldAlert size={17} className="text-danger" /> Có cảnh báo nguy cơ cần chú ý
          </div>
          <p className="text-sm text-soft mb-3">
            Một thân chủ của bạn vừa có kết quả sàng lọc cho thấy dấu hiệu nguy cơ cao. Vui lòng
            liên hệ sớm nhất có thể.
          </p>
          <button
            onClick={() => setView('clients')}
            className="btn-primary rounded-md px-4 py-2 text-sm"
          >
            Xem hồ sơ thân chủ
          </button>
        </div>
      )}
      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-3">Yêu cầu đặt lịch chờ xác nhận</div>
        {pending.length === 0 ? (
          <EmptyState text="Không có yêu cầu nào đang chờ." />
        ) : (
          <ul className="text-sm divide-y divide-app">
            {pending.map((a) => (
              <li key={a.id} className="py-2.5 flex justify-between">
                <span>
                  {a.clientName} · {a.slot}
                </span>
                <Badge tone="accent">Chờ xác nhận</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function TreatmentPlanCard({ state, actions, client, counselorId }) {
  const key = planKey(client.id, counselorId)
  const plan = state.treatmentPlans[key]
  const screeningResult = state.screeningResults[client.id] ?? null
  const suggestion = suggestedSessions(screeningResult?.severity?.level)
  const total = plan?.totalSessions ?? suggestion
  const [draft, setDraft] = useState(total)
  const completed = state.appointments.filter(
    (a) => a.clientId === client.id && a.counselorId === counselorId && a.status === 'hoan_thanh',
  ).length
  const pct = Math.min(100, Math.round((completed / total) * 100))
  const dirty = draft !== total

  return (
    <div className="bg-surface-soft border border-app rounded-lg p-4 mb-3">
      <div className="flex justify-between items-start flex-wrap gap-3 mb-3">
        <div>
          <div className="text-sm text-soft">Liệu trình tham vấn</div>
          <div className="font-medium text-ink">
            Đã hoàn thành {completed}/{total} buổi
            {!plan && <span className="text-xs text-soft"> (gợi ý theo mức độ sàng lọc)</span>}
          </div>
        </div>
        {screeningResult && (
          <Badge tone={screeningResult.riskFlag ? 'danger' : 'primary'}>
            {screeningResult.severity.level}
          </Badge>
        )}
      </div>
      <div className="h-1.5 bg-app rounded-full overflow-hidden mb-3">
        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <label className="text-xs text-soft">
          Tổng số buổi (8–12, điều chỉnh theo tình trạng thân chủ):
        </label>
        <select
          value={draft}
          onChange={(e) => setDraft(Number(e.target.value))}
          className="rounded-md px-2 py-1.5 text-sm"
        >
          {Array.from({ length: MAX_SESSIONS - MIN_SESSIONS + 1 }, (_, i) => MIN_SESSIONS + i).map(
            (n) => (
              <option key={n} value={n}>
                {n} buổi
              </option>
            ),
          )}
        </select>
        <button
          disabled={!dirty}
          onClick={() => actions.setTreatmentPlan(client.id, counselorId, draft)}
          className="btn-primary rounded-md px-3 py-1.5 text-sm disabled:opacity-40"
        >
          Lưu số buổi
        </button>
      </div>
    </div>
  )
}

function ScheduleView({ state, actions, session }) {
  const counselorId = session.profileId
  const myAppts = state.appointments.filter((a) => a.counselorId === counselorId)
  const myClients = useCounselorClients(state, counselorId)
  const statusMap = {
    cho_xac_nhan: { label: 'Chờ xác nhận', tone: 'accent' },
    xac_nhan: { label: 'Đã xác nhận', tone: 'success' },
    tu_choi: { label: 'Đã từ chối', tone: 'danger' },
    hoan_thanh: { label: 'Hoàn thành', tone: 'primary' },
  }
  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Lịch làm việc" />
      {myClients.length === 0 && <EmptyState text="Chưa có lịch hẹn nào." />}
      {myClients.map((client) => {
        const apptsForClient = myAppts.filter((a) => a.clientId === client.id)
        return (
          <div key={client.id} className="bg-surface border border-app rounded-lg p-5">
            <div className="font-medium text-ink mb-3">{client.name}</div>
            <TreatmentPlanCard
              state={state}
              actions={actions}
              client={client}
              counselorId={counselorId}
            />
            <div className="space-y-3">
              {apptsForClient.map((a) => (
                <div
                  key={a.id}
                  className="flex justify-between items-center flex-wrap gap-3 border-t border-app pt-3"
                >
                  <div className="text-sm text-soft flex items-center gap-1.5">
                    <CalendarDays size={14} /> {a.slot}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={statusMap[a.status].tone}>{statusMap[a.status].label}</Badge>
                    {a.status === 'cho_xac_nhan' && (
                      <>
                        <button
                          onClick={() => actions.updateAppointmentStatus(a.id, 'xac_nhan')}
                          className="btn-primary rounded-md px-3 py-1.5 text-sm flex items-center gap-1"
                        >
                          <Check size={14} /> Xác nhận
                        </button>
                        <button
                          onClick={() => actions.updateAppointmentStatus(a.id, 'tu_choi')}
                          className="btn-outline rounded-md px-3 py-1.5 text-sm flex items-center gap-1"
                        >
                          <X size={14} /> Từ chối
                        </button>
                      </>
                    )}
                    {a.status === 'xac_nhan' && (
                      <button
                        onClick={() => actions.updateAppointmentStatus(a.id, 'hoan_thanh')}
                        className="btn-outline rounded-md px-3 py-1.5 text-sm"
                      >
                        Đánh dấu hoàn thành
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ClientsView({ state, session }) {
  const counselorId = session.profileId
  const myClients = useCounselorClients(state, counselorId)
  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Thân chủ của tôi" />
      {myClients.length === 0 ? (
        <EmptyState text="Chưa có thân chủ nào đặt lịch với bạn." />
      ) : (
        myClients.map((client) => {
          const result = state.screeningResults[client.id] ?? null
          const moodLogs = state.moodLogs[client.id] ?? []
          const apptCount = state.appointments.filter(
            (a) => a.counselorId === counselorId && a.clientId === client.id,
          ).length
          return (
            <div key={client.id} className="bg-surface border border-app rounded-lg p-5 space-y-4">
              <div>
                <div className="font-medium text-ink">{client.name}</div>
                <div className="text-sm text-soft">{apptCount} lịch hẹn</div>
              </div>
              {result ? (
                <div className="text-sm">
                  <div className="text-soft mb-1">Kết quả sàng lọc gần nhất</div>
                  <div className="flex items-center gap-2">
                    <Badge tone={result.riskFlag ? 'danger' : 'primary'}>
                      {result.severity.level}
                    </Badge>
                    <span className="text-soft">Điểm PHQ-9: {result.score}/27</span>
                  </div>
                  {result.riskFlag && (
                    <div className="mt-3 flex items-center gap-2 text-danger text-sm">
                      <ShieldAlert size={15} /> Có dấu hiệu nguy cơ — ưu tiên liên hệ sớm.
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm text-soft">Thân chủ chưa hoàn thành sàng lọc.</div>
              )}
              {moodLogs.length > 0 && (
                <div>
                  <div className="text-soft text-sm mb-2">Xu hướng cảm xúc</div>
                  <div style={{ width: '100%', height: 140 }}>
                    <ResponsiveContainer>
                      <LineChart data={moodLogs}>
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--ink-soft)' }} />
                        <YAxis domain={[1, 5]} hide />
                        <Line
                          type="monotone"
                          dataKey="score"
                          stroke="var(--primary)"
                          strokeWidth={2}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )
        })
      )}
    </div>
  )
}

function CounselorChatView({ state, actions, session }) {
  const counselorId = session.profileId
  const myClients = useCounselorClients(state, counselorId)
  const [selected, setSelected] = useState(myClients[0]?.id ?? null)
  const activeClient = myClients.find((c) => c.id === selected) ?? myClients[0]
  const threadId = activeClient ? `${activeClient.id}-${counselorId}` : null

  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Trò chuyện với thân chủ" />
      {myClients.length === 0 ? (
        <EmptyState text="Chưa có thân chủ nào để trò chuyện." />
      ) : (
        <>
          <div className="flex gap-2 flex-wrap">
            {myClients.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelected(c.id)}
                className={`chip rounded-md px-3 py-1.5 text-sm ${activeClient?.id === c.id ? 'selected' : ''}`}
              >
                {c.name}
              </button>
            ))}
          </div>
          <ChatPanel
            threadLabel={activeClient.name}
            subtitle="Thân chủ"
            viewerRole="counselor"
            messages={state.messages[threadId] ?? []}
            onSend={(text) => actions.sendMessage(threadId, text, 'counselor')}
          />
        </>
      )}
    </div>
  )
}

function AssignExerciseView({ state, actions, session }) {
  const counselorId = session.profileId
  const myClients = useCounselorClients(state, counselorId)
  const [clientId, setClientId] = useState(myClients[0]?.id ?? null)
  const [selectedEx, setSelectedEx] = useState(state.exerciseLibrary[0]?.id)
  const [justAssigned, setJustAssigned] = useState(false)
  const activeClientId = clientId ?? myClients[0]?.id
  const activeClient = myClients.find((c) => c.id === activeClientId)

  if (myClients.length === 0)
    return (
      <div className="fade-in">
        <SectionHeading title="Giao bài tập CBT" />
        <EmptyState text="Chưa có thân chủ nào để giao bài tập." />
      </div>
    )

  return (
    <div className="fade-in space-y-5 max-w-xl">
      <SectionHeading title="Giao bài tập CBT" />
      <div className="bg-surface border border-app rounded-lg p-5 space-y-3">
        <div>
          <label className="text-xs text-soft mb-1 block">Thân chủ</label>
          <div className="flex flex-wrap gap-1.5">
            {myClients.map((c) => (
              <button
                key={c.id}
                onClick={() => setClientId(c.id)}
                className={`chip rounded-md px-3 py-1.5 text-sm ${activeClientId === c.id ? 'selected' : ''}`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <label className="text-xs text-soft mb-1 block pt-2">Bài tập</label>
        {state.exerciseLibrary.map((ex) => (
          <button
            key={ex.id}
            onClick={() => setSelectedEx(ex.id)}
            className={`chip w-full text-left rounded-md px-4 py-3 ${selectedEx === ex.id ? 'selected' : ''}`}
          >
            <div className="text-sm font-medium text-ink">{ex.title}</div>
            <div className="text-xs text-soft">
              {ex.category} · {ex.duration}
            </div>
          </button>
        ))}
        <button
          onClick={() => {
            actions.assignExercise(activeClientId, selectedEx, counselorId)
            setJustAssigned(true)
            setTimeout(() => setJustAssigned(false), 2500)
          }}
          className="btn-primary rounded-md px-4 py-2 text-sm w-full"
        >
          Giao bài tập này
        </button>
        {justAssigned && (
          <div className="text-sm text-success">Đã giao bài tập cho {activeClient?.name}.</div>
        )}
      </div>
    </div>
  )
}

function CaseNotesView({ state, actions, session }) {
  const counselorId = session.profileId
  const myClients = useCounselorClients(state, counselorId)
  const [clientId, setClientId] = useState(myClients[0]?.id ?? null)
  const activeClientId = clientId ?? myClients[0]?.id
  const [text, setText] = useState('')
  const myNotes = state.caseNotes.filter((n) => n.counselorId === counselorId)

  return (
    <div className="fade-in space-y-5 max-w-xl">
      <SectionHeading title="Ghi chú ca tư vấn" />
      {myClients.length === 0 ? (
        <EmptyState text="Chưa có thân chủ nào." />
      ) : (
        <div className="bg-surface border border-app rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {myClients.map((c) => (
              <button
                key={c.id}
                onClick={() => setClientId(c.id)}
                className={`chip rounded-md px-3 py-1.5 text-sm ${activeClientId === c.id ? 'selected' : ''}`}
              >
                {c.name}
              </button>
            ))}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            placeholder="Nội dung ghi chú cho buổi tư vấn..."
            className="w-full rounded-md px-3 py-2 text-sm"
          />
          <button
            onClick={() => {
              if (text.trim()) {
                const client = myClients.find((c) => c.id === activeClientId)
                actions.addCaseNote(activeClientId, client?.name, counselorId, text)
                setText('')
              }
            }}
            className="btn-primary rounded-md px-4 py-2 text-sm"
          >
            Lưu ghi chú
          </button>
        </div>
      )}
      <div className="space-y-3">
        {myNotes.length === 0 && <EmptyState text="Chưa có ghi chú nào." />}
        {[...myNotes].reverse().map((n) => (
          <div key={n.id} className="bg-surface border border-app rounded-lg p-4 text-sm">
            <div className="text-xs text-soft mb-1">
              {n.clientName} · {n.date}
            </div>
            <div className="text-ink">{n.text}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------------- */
/* Admin views                                                             */
/* ---------------------------------------------------------------------- */

function AdminDashboard({ state, setView }) {
  const pending = state.counselors.filter((c) => c.status === 'pending').length
  const alerts = state.riskAlerts.filter((a) => a.status === 'moi').length
  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Tổng quan hệ thống" />
      <div className="grid md:grid-cols-4 gap-4">
        <StatCard label="Thân chủ đã đăng ký" value={state.clients.length} />
        <StatCard
          label="Tâm lý viên đã duyệt"
          value={state.counselors.filter((c) => c.status === 'approved').length}
        />
        <StatCard label="Hồ sơ chờ duyệt" value={pending} />
        <StatCard label="Cảnh báo đang mở" value={alerts} />
      </div>
      {alerts > 0 && (
        <div className="bg-danger-soft border border-app rounded-lg p-5 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 text-ink font-medium">
            <ShieldAlert size={17} className="text-danger" /> Có {alerts} cảnh báo nguy cơ chưa xử
            lý
          </div>
          <button
            onClick={() => setView('alerts')}
            className="btn-primary rounded-md px-4 py-2 text-sm"
          >
            Xem cảnh báo
          </button>
        </div>
      )}
      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-4">Lịch hẹn theo trạng thái</div>
        <div style={{ width: '100%', height: 220 }}>
          <ResponsiveContainer>
            <BarChart
              data={[
                {
                  name: 'Chờ xác nhận',
                  value: state.appointments.filter((a) => a.status === 'cho_xac_nhan').length,
                },
                {
                  name: 'Đã xác nhận',
                  value: state.appointments.filter((a) => a.status === 'xac_nhan').length,
                },
                {
                  name: 'Hoàn thành',
                  value: state.appointments.filter((a) => a.status === 'hoan_thanh').length,
                },
                {
                  name: 'Từ chối',
                  value: state.appointments.filter((a) => a.status === 'tu_choi').length,
                },
              ]}
            >
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--ink-soft)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--ink-soft)' }} />
              <Tooltip
                contentStyle={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  fontSize: 13,
                }}
              />
              <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

function ApprovalsView({ state, actions }) {
  const pending = state.counselors.filter((c) => c.status === 'pending')
  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Duyệt hồ sơ tâm lý viên" />
      {pending.length === 0 && <EmptyState text="Không có hồ sơ nào đang chờ duyệt." />}
      {pending.map((c) => (
        <div
          key={c.id}
          className="bg-surface border border-app rounded-lg p-5 flex justify-between items-start flex-wrap gap-3"
        >
          <div>
            <div className="font-medium text-ink">{c.name}</div>
            <div className="text-xs text-soft mb-2">
              {c.email} · {c.exp}
            </div>
            <p className="text-sm text-soft max-w-md mb-2">{c.bio}</p>
            <div className="flex gap-1.5 flex-wrap">
              {c.specialty.map((s) => (
                <Badge key={s} tone="primary">
                  {s}
                </Badge>
              ))}
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => actions.setCounselorStatus(c.id, 'approved')}
              className="btn-primary rounded-md px-3.5 py-2 text-sm flex items-center gap-1.5"
            >
              <Check size={14} /> Duyệt
            </button>
            <button
              onClick={() => actions.setCounselorStatus(c.id, 'rejected')}
              className="btn-outline rounded-md px-3.5 py-2 text-sm flex items-center gap-1.5"
            >
              <X size={14} /> Từ chối
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

function UsersView({ state, actions }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  function submit() {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Vui lòng điền đầy đủ thông tin.')
      return
    }
    if (state.accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
      setError('Email đã được sử dụng.')
      return
    }
    setError('')
    actions.addAdminAccount(name.trim(), email.trim(), password)
    setName('')
    setEmail('')
    setPassword('')
  }

  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Người dùng hệ thống" />

      <div>
        <div className="text-sm text-soft mb-2">Tâm lý viên</div>
        <div className="bg-surface border border-app rounded-lg divide-y divide-app">
          {state.counselors.map((c) => (
            <div key={c.id} className="px-5 py-3 flex justify-between items-center text-sm">
              <div>
                <div className="text-ink">{c.name}</div>
                <div className="text-xs text-soft">{c.email}</div>
              </div>
              <Badge
                tone={
                  c.status === 'approved' ? 'success' : c.status === 'pending' ? 'accent' : 'danger'
                }
              >
                {c.status === 'approved'
                  ? 'Đã duyệt'
                  : c.status === 'pending'
                    ? 'Chờ duyệt'
                    : 'Từ chối'}
              </Badge>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="text-sm text-soft mb-2">Thân chủ</div>
        <div className="bg-surface border border-app rounded-lg divide-y divide-app">
          {state.clients.length === 0 && (
            <div className="px-5 py-3 text-sm text-soft">Chưa có thân chủ nào đăng ký.</div>
          )}
          {state.clients.map((c) => (
            <div key={c.id} className="px-5 py-3 flex justify-between items-center text-sm">
              <div>
                <div className="text-ink">{c.name}</div>
                <div className="text-xs text-soft">{c.email}</div>
              </div>
              <Badge tone="success">Đang hoạt động</Badge>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="text-sm text-soft mb-2">Tài khoản quản trị</div>
        <div className="bg-surface border border-app rounded-lg divide-y divide-app mb-3">
          {state.accounts
            .filter((a) => a.role === 'admin')
            .map((a) => (
              <div key={a.id} className="px-5 py-3 flex justify-between items-center text-sm">
                <span className="text-ink">{a.name}</span>
                <span className="text-xs text-soft">{a.email}</span>
              </div>
            ))}
        </div>
        <div className="bg-surface border border-app rounded-lg p-5 space-y-3 max-w-sm">
          <div className="text-sm font-medium text-ink">Thêm quản trị viên mới</div>
          {error && (
            <div className="bg-danger-soft text-danger text-sm rounded-md px-3 py-2">{error}</div>
          )}
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Họ và tên"
            className="w-full rounded-md px-3 py-2 text-sm"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-md px-3 py-2 text-sm"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mật khẩu"
            className="w-full rounded-md px-3 py-2 text-sm"
          />
          <button
            onClick={submit}
            className="btn-primary rounded-md px-4 py-2 text-sm flex items-center gap-1.5"
          >
            <PlusCircle size={15} /> Tạo tài khoản
          </button>
        </div>
      </div>
    </div>
  )
}

function AlertsView({ state, actions }) {
  return (
    <div className="fade-in space-y-4">
      <SectionHeading title="Cảnh báo nguy cơ" />
      {state.riskAlerts.length === 0 && <EmptyState text="Không có cảnh báo nào." />}
      {state.riskAlerts.map((a) => (
        <div
          key={a.id}
          className="bg-surface border border-app rounded-lg p-5 flex justify-between items-center flex-wrap gap-3"
        >
          <div>
            <div className="flex items-center gap-2 font-medium text-ink">
              <ShieldAlert size={16} className="text-danger" /> {a.clientName}
            </div>
            <div className="text-xs text-soft mt-1">
              Nguồn: {a.source} · Phát hiện: {a.detectedAt}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="danger">Mức {a.severity}</Badge>
            {a.status === 'moi' ? (
              <button
                onClick={() => actions.resolveAlert(a.id)}
                className="btn-outline rounded-md px-3.5 py-2 text-sm"
              >
                Đánh dấu đã xử lý
              </button>
            ) : (
              <Badge tone="success">Đã xử lý</Badge>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

function LibraryView({ state, actions }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [content, setContent] = useState('')
  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Kho bài tập CBT" />
      <div className="bg-surface border border-app rounded-lg p-5 space-y-3">
        <div className="font-medium text-ink text-sm mb-1">Thêm bài tập mới</div>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Tên bài tập"
          className="w-full rounded-md px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Chủ đề (vd: Thư giãn)"
          className="w-full rounded-md px-3 py-2 text-sm"
        />
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={2}
          placeholder="Nội dung hướng dẫn"
          className="w-full rounded-md px-3 py-2 text-sm"
        />
        <button
          onClick={() => {
            if (title && content) {
              actions.addExercise(title, category || 'Khác', content)
              setTitle('')
              setCategory('')
              setContent('')
            }
          }}
          className="btn-primary rounded-md px-4 py-2 text-sm flex items-center gap-1.5"
        >
          <PlusCircle size={15} /> Thêm vào kho
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {state.exerciseLibrary.map((ex) => (
          <div key={ex.id} className="bg-surface border border-app rounded-lg p-4">
            <div className="font-medium text-ink text-sm">{ex.title}</div>
            <div className="text-xs text-soft mb-2">
              {ex.category} · {ex.duration}
            </div>
            <p className="text-sm text-soft">{ex.content}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function ReportsView({ state }) {
  const allMoodLogs = Object.values(state.moodLogs).flat()
  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Thống kê" />
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard
          label="Đánh giá trung bình"
          value={
            state.reviews.length
              ? (state.reviews.reduce((a, r) => a + r.rating, 0) / state.reviews.length).toFixed(1)
              : '—'
          }
          sub={`${state.reviews.length} lượt đánh giá`}
        />
        <StatCard label="Bài tập trong kho" value={state.exerciseLibrary.length} />
        <StatCard label="Ghi chú ca đã lưu" value={state.caseNotes.length} />
      </div>
      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-4">Số lượt ghi nhật ký cảm xúc theo thân chủ</div>
        {state.clients.length === 0 ? (
          <EmptyState text="Chưa có dữ liệu." />
        ) : (
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <BarChart
                data={state.clients.map((c) => ({
                  name: c.name,
                  value: (state.moodLogs[c.id] ?? []).length,
                }))}
              >
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--ink-soft)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--ink-soft)' }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    fontSize: 13,
                  }}
                />
                <Bar dataKey="value" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
      <div className="text-xs text-soft">
        {allMoodLogs.length} lượt ghi nhật ký cảm xúc trên toàn hệ thống.
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------------- */
/* Supervisor views                                                        */
/* ---------------------------------------------------------------------- */
/* Giám sát viên: quan sát các buổi trò chuyện giữa thân chủ và tâm lý viên,
   theo dõi tiến trình liệu trình, và ghi chú giám sát — không tham gia trò chuyện. */

function counselorClientPairs(state) {
  const seen = new Set()
  const pairs = []
  state.appointments.forEach((a) => {
    const k = planKey(a.clientId, a.counselorId)
    if (!seen.has(k)) {
      seen.add(k)
      pairs.push({
        key: k,
        clientId: a.clientId,
        counselorId: a.counselorId,
        clientName: a.clientName,
        counselorName: a.counselorName,
      })
    }
  })
  return pairs
}

function ChatTranscript({ messages, clientName, counselorName }) {
  return (
    <div className="bg-surface border border-app rounded-lg flex flex-col h-[480px]">
      <div className="px-5 py-4 border-b border-app">
        <div className="font-medium text-ink">
          {clientName} · {counselorName}
        </div>
        <div className="text-xs text-soft">
          Chế độ chỉ xem — giám sát viên không gửi tin nhắn vào cuộc trò chuyện này
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-sm text-soft">Chưa có tin nhắn nào giữa hai bên.</div>
        )}
        {messages.map((m, i) => {
          const isClient = m.sender === 'client'
          return (
            <div key={i} className={`flex ${isClient ? 'justify-start' : 'justify-end'}`}>
              <div className="max-w-[75%]">
                <div className={`text-xs text-soft mb-1 ${isClient ? 'text-left' : 'text-right'}`}>
                  {isClient ? 'Thân chủ' : 'Tâm lý viên'}
                </div>
                <div
                  className={`rounded-lg px-3.5 py-2 text-sm ${isClient ? 'bg-surface-soft text-ink' : 'bg-primary text-onprimary'}`}
                >
                  {m.text}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function SupervisorDashboard({ state, setView }) {
  const pairs = counselorClientPairs(state)
  const alerts = state.riskAlerts.filter((a) => a.status === 'moi').length
  const totalMessages = Object.entries(state.messages)
    .filter(([threadId]) => !threadId.startsWith('ai-'))
    .reduce((sum, [, msgs]) => sum + msgs.length, 0)

  return (
    <div className="fade-in space-y-6">
      <SectionHeading title="Tổng quan giám sát" eyebrow="Xin chào" />
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label="Cặp thân chủ – tâm lý viên đang theo dõi" value={pairs.length} />
        <StatCard label="Tin nhắn trực tiếp đã trao đổi" value={totalMessages} />
        <StatCard label="Cảnh báo nguy cơ mới" value={alerts} />
      </div>
      {alerts > 0 && (
        <div className="bg-danger-soft border border-app rounded-lg p-5 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 text-ink font-medium">
            <ShieldAlert size={17} className="text-danger" /> Có {alerts} cảnh báo nguy cơ chưa xử
            lý
          </div>
          <button
            onClick={() => setView('alerts')}
            className="btn-primary rounded-md px-4 py-2 text-sm"
          >
            Xem cảnh báo
          </button>
        </div>
      )}
      <div className="bg-surface border border-app rounded-lg p-5">
        <div className="font-medium text-ink mb-3">Các cặp đang diễn ra buổi tư vấn</div>
        {pairs.length === 0 ? (
          <EmptyState text="Chưa có lịch hẹn nào để giám sát." />
        ) : (
          <ul className="text-sm divide-y divide-app">
            {pairs.map((p) => (
              <li key={p.key} className="py-2.5 flex justify-between">
                <span>
                  {p.clientName} · {p.counselorName}
                </span>
                <button
                  onClick={() => setView('monitor')}
                  className="text-primary flex items-center gap-1 text-sm"
                >
                  <Eye size={14} /> Xem
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function SupervisorMonitorView({ state, actions }) {
  const pairs = useMemo(() => counselorClientPairs(state), [state.appointments])
  const [selectedKey, setSelectedKey] = useState(pairs[0]?.key ?? null)
  const active = pairs.find((p) => p.key === selectedKey) ?? pairs[0]
  const [note, setNote] = useState('')

  if (pairs.length === 0) {
    return (
      <div className="fade-in">
        <SectionHeading title="Giám sát trò chuyện" />
        <EmptyState text="Chưa có cuộc trò chuyện thân chủ – tâm lý viên nào để giám sát." />
      </div>
    )
  }

  const threadId = `${active.clientId}-${active.counselorId}`
  const messages = state.messages[threadId] ?? []
  const plan = state.treatmentPlans[planKey(active.clientId, active.counselorId)]
  const screeningResult = state.screeningResults[active.clientId] ?? null
  const totalSessions = plan?.totalSessions ?? suggestedSessions(screeningResult?.severity?.level)
  const completed = state.appointments.filter(
    (a) =>
      a.clientId === active.clientId &&
      a.counselorId === active.counselorId &&
      a.status === 'hoan_thanh',
  ).length
  const notesForPair = state.supervisorNotes.filter(
    (n) => n.clientId === active.clientId && n.counselorId === active.counselorId,
  )

  return (
    <div className="fade-in space-y-4">
      <SectionHeading
        title="Giám sát trò chuyện"
        eyebrow="Theo dõi buổi tư vấn giữa thân chủ và tâm lý viên"
      />
      <div className="flex gap-2 flex-wrap">
        {pairs.map((p) => (
          <button
            key={p.key}
            onClick={() => setSelectedKey(p.key)}
            className={`chip rounded-md px-3 py-1.5 text-sm ${selectedKey === p.key || (!selectedKey && p.key === pairs[0].key) ? 'selected' : ''}`}
          >
            {p.clientName} · {p.counselorName}
          </button>
        ))}
      </div>

      <div className="bg-surface-soft border border-app rounded-lg p-4 flex items-center justify-between flex-wrap gap-3">
        <div className="text-sm text-ink">
          Liệu trình: đã hoàn thành{' '}
          <span className="font-medium">
            {completed}/{totalSessions}
          </span>{' '}
          buổi
        </div>
        {screeningResult && (
          <Badge tone={screeningResult.riskFlag ? 'danger' : 'primary'}>
            {screeningResult.severity.level}
          </Badge>
        )}
      </div>

      <ChatTranscript
        messages={messages}
        clientName={active.clientName}
        counselorName={active.counselorName}
      />

      <div className="bg-surface border border-app rounded-lg p-5 space-y-3">
        <div className="font-medium text-ink text-sm">Ghi chú giám sát</div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="Nhận xét, hướng dẫn giám sát cho ca này..."
          className="w-full rounded-md px-3 py-2 text-sm"
        />
        <button
          onClick={() => {
            if (note.trim()) {
              actions.addSupervisorNote(
                active.clientId,
                active.clientName,
                active.counselorId,
                active.counselorName,
                note,
              )
              setNote('')
            }
          }}
          className="btn-primary rounded-md px-4 py-2 text-sm"
        >
          Lưu ghi chú
        </button>
        <div className="space-y-2 pt-2">
          {notesForPair.length === 0 && (
            <div className="text-sm text-soft">Chưa có ghi chú giám sát cho ca này.</div>
          )}
          {[...notesForPair].reverse().map((n) => (
            <div key={n.id} className="border-t border-app pt-2 text-sm">
              <div className="text-xs text-soft mb-1">{n.date}</div>
              <div className="text-ink">{n.text}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------------- */
/* Root app                                                                 */
/* ---------------------------------------------------------------------- */

export default function App() {
  const [authLoading, setAuthLoading] = useState(true)
  const [session, setSession] = useState(null)
  const [view, setView] = useState('dashboard')

  const [accounts, setAccounts] = useState(INITIAL_ACCOUNTS)
  const [clients, setClients] = useState(INITIAL_CLIENTS)
  const [counselors, setCounselors] = useState(INITIAL_COUNSELORS)
  const [exerciseLibrary, setExerciseLibrary] = useState(INITIAL_EXERCISES)
  const [screeningResults, setScreeningResults] = useState({})
  const [appointments, setAppointments] = useState([])
  const [moodLogs, setMoodLogs] = useState(INITIAL_MOOD_LOGS)
  const [exercisesAssigned, setExercisesAssigned] = useState([])
  const [messages, setMessages] = useState({})
  const [riskAlerts, setRiskAlerts] = useState([])
  const [caseNotes, setCaseNotes] = useState([])
  const [reviews, setReviews] = useState([])
  const [treatmentPlans, setTreatmentPlans] = useState({})
  const [supervisorNotes, setSupervisorNotes] = useState([])

  const state = {
    accounts,
    clients,
    counselors,
    exerciseLibrary,
    screeningResults,
    appointments,
    moodLogs,
    exercisesAssigned,
    messages,
    riskAlerts,
    caseNotes,
    reviews,
    treatmentPlans,
    supervisorNotes,
  }

  // Load saved data (accounts/profiles + everything else) once on mount.
  useEffect(() => {
    let alive = true
    ;(async () => {
      let db = null
      try {
        const res = await window.storage.get(DB_KEY, false)
        db = JSON.parse(res.value)
      } catch (e) {
        db = null // no saved data yet — keep the built-in demo defaults
      }
      if (alive && db) {
        setAccounts(db.accounts ?? INITIAL_ACCOUNTS)
        setClients(db.clients ?? INITIAL_CLIENTS)
        setCounselors(db.counselors ?? INITIAL_COUNSELORS)
        setExerciseLibrary(db.exerciseLibrary ?? INITIAL_EXERCISES)
        setScreeningResults(db.screeningResults ?? {})
        setAppointments(db.appointments ?? [])
        setMoodLogs(db.moodLogs ?? INITIAL_MOOD_LOGS)
        setExercisesAssigned(db.exercisesAssigned ?? [])
        setMessages(db.messages ?? {})
        setRiskAlerts(db.riskAlerts ?? [])
        setCaseNotes(db.caseNotes ?? [])
        setReviews(db.reviews ?? [])
        setTreatmentPlans(db.treatmentPlans ?? {})
        setSupervisorNotes(db.supervisorNotes ?? [])
      }
      const accountsForSession = db?.accounts ?? INITIAL_ACCOUNTS
      try {
        const sess = await window.storage.get(SESSION_KEY, false)
        const savedId = JSON.parse(sess.value)
        const found = accountsForSession.find((a) => a.id === savedId)
        if (alive && found) setSession(found)
      } catch (e) {
        // no saved session — user will see the login/register screen
      }
      if (alive) setAuthLoading(false)
    })()
    return () => {
      alive = false
    }
  }, [])

  // Persist every profile/account and all app data whenever it changes.
  useEffect(() => {
    if (authLoading) return
    ;(async () => {
      try {
        await window.storage.set(
          DB_KEY,
          JSON.stringify({
            accounts,
            clients,
            counselors,
            exerciseLibrary,
            screeningResults,
            appointments,
            moodLogs,
            exercisesAssigned,
            messages,
            riskAlerts,
            caseNotes,
            reviews,
            treatmentPlans,
            supervisorNotes,
          }),
          false,
        )
      } catch (e) {
        // saving failed silently — the app keeps working for this session
      }
    })()
  }, [
    authLoading,
    accounts,
    clients,
    counselors,
    exerciseLibrary,
    screeningResults,
    appointments,
    moodLogs,
    exercisesAssigned,
    messages,
    riskAlerts,
    caseNotes,
    reviews,
    treatmentPlans,
    supervisorNotes,
  ])

  const actions = {
    setScreeningResult: (clientId, result) =>
      setScreeningResults((s) => ({ ...s, [clientId]: result })),
    addRiskAlert: (clientId, clientName) =>
      setRiskAlerts((r) => [
        ...r,
        {
          id: r.length + 1,
          clientId,
          clientName,
          severity: 'cao',
          status: 'moi',
          source: 'Sàng lọc AI',
          detectedAt: 'hôm nay',
        },
      ]),
    addAppointment: (clientId, clientName, counselor, slot) =>
      setAppointments((a) => [
        ...a,
        {
          id: a.length + 1,
          clientId,
          clientName,
          counselorId: counselor.id,
          counselorName: counselor.name,
          slot,
          status: 'cho_xac_nhan',
          reviewed: false,
        },
      ]),
    updateAppointmentStatus: (id, status) =>
      setAppointments((appts) => appts.map((a) => (a.id === id ? { ...a, status } : a))),
    submitReview: (id, rating, comment) => {
      setAppointments((appts) =>
        appts.map((a) => (a.id === id ? { ...a, reviewed: true, rating } : a)),
      )
      setReviews((r) => [...r, { id: r.length + 1, appointmentId: id, rating, comment }])
    },
    addMoodLog: (clientId, score, note) =>
      setMoodLogs((m) => ({
        ...m,
        [clientId]: [
          ...(m[clientId] ?? []),
          { id: (m[clientId]?.length ?? 0) + 1, date: 'hôm nay', score, note },
        ],
      })),
    completeExercise: (id) =>
      setExercisesAssigned((e) => e.map((x) => (x.id === id ? { ...x, status: 'done' } : x))),
    assignExercise: (clientId, exerciseId, counselorId) =>
      setExercisesAssigned((e) => [
        ...e,
        { id: e.length + 1, clientId, exerciseId, counselorId, status: 'todo' },
      ]),
    sendMessage: (threadId, text, senderRole) => {
      setMessages((m) => ({
        ...m,
        [threadId]: [...(m[threadId] ?? []), { sender: senderRole, text }],
      }))
      if (threadId.startsWith('ai-')) {
        setTimeout(
          () =>
            setMessages((m) => ({
              ...m,
              [threadId]: [...(m[threadId] ?? []), { sender: 'ai', text: aiReplyTo(text) }],
            })),
          500,
        )
      } else if (senderRole === 'client') {
        setTimeout(
          () =>
            setMessages((m) => ({
              ...m,
              [threadId]: [
                ...(m[threadId] ?? []),
                {
                  sender: 'counselor',
                  text: 'Cảm ơn bạn đã chia sẻ, mình sẽ phản hồi kỹ hơn trong buổi tư vấn tới nhé.',
                },
              ],
            })),
          900,
        )
      }
    },
    addCaseNote: (clientId, clientName, counselorId, text) =>
      setCaseNotes((n) => [
        ...n,
        { id: n.length + 1, clientId, clientName, counselorId, text, date: 'hôm nay' },
      ]),
    setCounselorStatus: (id, status) =>
      setCounselors((cs) => cs.map((c) => (c.id === id ? { ...c, status } : c))),
    resolveAlert: (id) =>
      setRiskAlerts((r) => r.map((a) => (a.id === id ? { ...a, status: 'resolved' } : a))),
    addExercise: (title, category, content) =>
      setExerciseLibrary((lib) => [
        ...lib,
        { id: `ex${lib.length + 1}`, title, category, duration: '10 phút', content },
      ]),
    setTreatmentPlan: (clientId, counselorId, totalSessions) =>
      setTreatmentPlans((tp) => ({ ...tp, [planKey(clientId, counselorId)]: { totalSessions } })),
    addSupervisorNote: (clientId, clientName, counselorId, counselorName, text) =>
      setSupervisorNotes((n) => [
        ...n,
        {
          id: n.length + 1,
          clientId,
          clientName,
          counselorId,
          counselorName,
          text,
          date: 'hôm nay',
        },
      ]),

    login: async (account) => {
      setSession(account)
      setView('dashboard')
      try {
        await window.storage.set(SESSION_KEY, JSON.stringify(account.id), false)
      } catch (e) {}
    },
    logout: async () => {
      setSession(null)
      try {
        await window.storage.delete(SESSION_KEY, false)
      } catch (e) {}
    },
    registerClient: async ({ name, email, password, dob, phone }) => {
      const newId = (clients.length ? Math.max(...clients.map((c) => c.id)) : 0) + 1
      const newAccountId = (accounts.length ? Math.max(...accounts.map((a) => a.id)) : 0) + 1
      setClients((cs) => [...cs, { id: newId, name, email, dob, phone }])
      const account = { id: newAccountId, email, password, role: 'client', profileId: newId, name }
      setAccounts((a) => [...a, account])
      setSession(account)
      setView('dashboard')
      try {
        await window.storage.set(SESSION_KEY, JSON.stringify(account.id), false)
      } catch (e) {}
    },
    registerCounselor: async ({ name, email, password, exp, bio, specialty }) => {
      const newId = (counselors.length ? Math.max(...counselors.map((c) => c.id)) : 0) + 1
      const newAccountId = (accounts.length ? Math.max(...accounts.map((a) => a.id)) : 0) + 1
      setCounselors((cs) => [
        ...cs,
        {
          id: newId,
          name,
          email,
          specialty: specialty.length ? specialty : ['Chưa cập nhật'],
          exp: exp || 'Chưa cập nhật',
          rating: 5,
          bio: bio || '',
          status: 'pending',
        },
      ])
      const account = {
        id: newAccountId,
        email,
        password,
        role: 'counselor',
        profileId: newId,
        name,
      }
      setAccounts((a) => [...a, account])
      setSession(account)
      setView('dashboard')
      try {
        await window.storage.set(SESSION_KEY, JSON.stringify(account.id), false)
      } catch (e) {}
    },
    addAdminAccount: (name, email, password) =>
      setAccounts((a) => [
        ...a,
        {
          id: (a.length ? Math.max(...a.map((x) => x.id)) : 0) + 1,
          email,
          password,
          role: 'admin',
          profileId: null,
          name,
        },
      ]),
  }

  if (authLoading) return <LoadingScreen />

  if (!session) {
    return (
      <AuthScreen
        accounts={accounts}
        onLogin={actions.login}
        onRegisterClient={actions.registerClient}
        onRegisterCounselor={actions.registerCounselor}
      />
    )
  }

  function renderView() {
    const role = session.role
    if (role === 'client') {
      if (view === 'dashboard')
        return <ClientDashboard state={state} session={session} setView={setView} />
      if (view === 'screening')
        return <ScreeningFlow state={state} actions={actions} session={session} setView={setView} />
      if (view === 'match')
        return (
          <CounselorFinder state={state} actions={actions} session={session} setView={setView} />
        )
      if (view === 'appointments')
        return <AppointmentsView state={state} actions={actions} session={session} />
      if (view === 'chat')
        return <ClientChatView state={state} actions={actions} session={session} />
      if (view === 'mood')
        return <MoodJournalView state={state} actions={actions} session={session} />
      if (view === 'exercises')
        return <ExercisesClientView state={state} actions={actions} session={session} />
    }
    if (role === 'counselor') {
      if (view === 'dashboard')
        return <CounselorDashboard state={state} session={session} setView={setView} />
      if (view === 'schedule')
        return <ScheduleView state={state} actions={actions} session={session} />
      if (view === 'clients') return <ClientsView state={state} session={session} />
      if (view === 'chat')
        return <CounselorChatView state={state} actions={actions} session={session} />
      if (view === 'assign')
        return <AssignExerciseView state={state} actions={actions} session={session} />
      if (view === 'notes')
        return <CaseNotesView state={state} actions={actions} session={session} />
    }
    if (role === 'admin') {
      if (view === 'dashboard') return <AdminDashboard state={state} setView={setView} />
      if (view === 'approvals') return <ApprovalsView state={state} actions={actions} />
      if (view === 'users') return <UsersView state={state} actions={actions} />
      if (view === 'alerts') return <AlertsView state={state} actions={actions} />
      if (view === 'library') return <LibraryView state={state} actions={actions} />
      if (view === 'reports') return <ReportsView state={state} />
    }
    if (role === 'supervisor') {
      if (view === 'dashboard') return <SupervisorDashboard state={state} setView={setView} />
      if (view === 'monitor') return <SupervisorMonitorView state={state} actions={actions} />
      if (view === 'alerts') return <AlertsView state={state} actions={actions} />
    }
    return null
  }

  return (
    <div className="an-nhien min-h-screen bg-app text-ink flex">
      <ThemeStyles />
      <Sidebar session={session} view={view} setView={setView} onLogout={actions.logout} />
      <main className="flex-1 p-8 max-w-5xl">{renderView()}</main>
    </div>
  )
}
