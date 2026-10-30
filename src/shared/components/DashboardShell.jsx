import {
  LayoutDashboard,
  ClipboardList,
  Users,
  MessageCircle,
  BookOpen,
  PenLine,
  Newspaper,
  Calendar,
  GraduationCap,
  FileText,
  User as UserIcon,
  UserPlus,
  AlertTriangle,
  ListChecks,
  BarChart3,
  CheckCircle,
  Library,
  Bell,
  Brain,
  FileQuestion,
  HelpCircle,
  ListOrdered,
  Handshake,
  Quote,
  Phone,
  KeyRound,
  LogOut,
  Menu,
  Play,
  Trash2,
  X,
  ChevronDown,
  Activity,
  ScrollText,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useMatch, useNavigate } from 'react-router-dom'

import { useLogout } from '@/features/auth/data/useAuth'
import { usePhq9History } from '@/features/clinical/data/useClinical'
import { cn } from '@/lib/utils'
import { MegaMenu } from '@/shared/components/MegaMenu'
import { UserAvatarDropdown } from '@/shared/components/UserAvatarDropdown'
import { ROLE_LABELS, ROLE_HOME_PATH } from '@/shared/constants/roles'
import { SUPERVISOR_CORE_NAV } from '@/shared/constants/supervisorNav'
import { useActiveThreadStore } from '@/stores/activeThreadStore'
import { useAuthStore } from '@/stores/authStore'

/* =====================================================================
   NAV DATA — Tách Core (workflow chính) vs Secondary (cấu hình tài khoản).
   Tiêu chí: items trong luồng nghiệp vụ hàng tuần → CORE (giữ trong
   shell/items phụ → SECONDARY (avatar dropdown, không làm nhiễu nav chính).
   ===================================================================== */

// Client top-nav: Dashboard + 5 mega-group, mỗi nhóm tối đa 4 mục
// (Đánh giá, Tham vấn viên, Hỗ trợ, Học tập, Kiểm tra).
// Hồ sơ, thông báo và xoá tài khoản thuộc nhóm thiết lập trong avatar dropdown.
const CLIENT_TOP_LEVEL_NAV = [
  { to: '/client/dashboard', label: 'Bảng điều khiển', icon: LayoutDashboard },
]

/** Group "Đánh giá" — PHQ-9 intake, screening định kỳ, mood log. */
const ASSESSMENT_GROUP = {
  id: 'assessment',
  label: 'Đánh giá',
  icon: ClipboardList,
  children: [
    {
      to: '/client/intake',
      label: 'Đánh giá ban đầu',
      shortLabel: 'Đánh giá ban đầu',
      icon: ClipboardList,
      description: 'Làm 1 lần khi bắt đầu — 5 bước gồm PHQ-9, mục tiêu, đánh giá phù hợp.',
      statusSource: 'intake',
    },
    {
      to: '/client/screening',
      label: 'Theo dõi định kỳ',
      shortLabel: 'Theo dõi định kỳ',
      icon: BarChart3,
      description: 'Đo lại PHQ-9 / GAD-7 mỗi 2 tuần để theo dõi tiến triển.',
      statusSource: 'screening',
    },
    { to: '/client/mood', label: 'Nhật ký tâm trạng', icon: PenLine },
  ],
}

/** Group "Tham vấn viên" — tìm người phù hợp, yêu cầu, tin nhắn, lịch buổi. */
const COUNSELORS_GROUP = {
  id: 'counselors',
  label: 'Tham vấn viên',
  icon: Users,
  children: [
    { to: '/client/counselors', label: 'Tìm tham vấn viên', icon: Users },
    { to: '/client/my-requests', label: 'Yêu cầu kết nối', icon: UserPlus },
    { to: '/client/chat', label: 'Tin nhắn với TVV', icon: MessageCircle },
    { to: '/client/sessions', label: 'Buổi trị liệu', icon: Calendar },
  ],
}

/** Group "Hỗ trợ" — những lối cần ngay: chat AI 24/7, khẩn cấp. */
const SUPPORT_GROUP = {
  id: 'support',
  label: 'Hỗ trợ',
  icon: Zap,
  children: [
    { to: '/client/chat/ai', label: 'Trò chuyện với AI', icon: Brain },
    { to: '/client/crisis-support', label: 'Hỗ trợ khẩn cấp', icon: Phone },
  ],
}

/** Group "Học tập" — chương trình CBT, bài tập, bài viết. */
const LEARNING_GROUP = {
  id: 'learning',
  label: 'Học tập',
  icon: BookOpen,
  children: [
    { to: '/client/curriculum', label: 'Chương trình CBT', icon: GraduationCap },
    { to: '/client/exercises', label: 'Bài tập', icon: BookOpen },
    { to: '/client/articles', label: 'Bài viết', icon: Newspaper },
  ],
}

/** Group "Kiểm tra" — quiz được giao và ôn tập với AI. */
const QUIZ_GROUP = {
  id: 'quiz',
  label: 'Kiểm tra',
  icon: ListChecks,
  children: [
    { to: '/client/quizzes', label: 'Quiz của tôi', icon: ListChecks },
    { to: '/client/quiz', label: 'Ôn tập AI', icon: Brain },
  ],
}

const CLIENT_NAV_GROUPS = [
  ASSESSMENT_GROUP,
  COUNSELORS_GROUP,
  SUPPORT_GROUP,
  LEARNING_GROUP,
  QUIZ_GROUP,
]

const CLIENT_SECONDARY_NAV = [
  { to: '/client/profile', label: 'Hồ sơ cá nhân', icon: UserIcon },
  { to: '/client/notifications', label: 'Thông báo & Email', icon: Bell },
  { to: '/client/delete-account', label: 'Xóa tài khoản', icon: Trash2 },
]

// Therapist: workflow chính ở sidebar; bảo mật, thông báo và tài khoản ở dropdown.
const THERAPIST_CORE_NAV = [
  { to: '/therapist/dashboard', label: 'Bảng điều khiển', icon: LayoutDashboard },
  { to: '/therapist/chat', label: 'Tin nhắn', icon: MessageCircle },
  { to: '/therapist/clients', label: 'Khách hàng', icon: Users },
  { to: '/therapist/notes', label: 'Ghi chú', icon: FileText },
  { to: '/therapist/schedule', label: 'Lịch', icon: Calendar },
  { to: '/therapist/assignments', label: 'Bài tập', icon: FileQuestion },
  { to: '/therapist/quiz-bank', label: 'Ngân hàng câu hỏi', icon: Library },
  // Phase E — kho chương trình giảng dạy (kho chung + kho của tôi).
  { to: '/therapist/courses', label: 'Kho chương trình giảng dạy', icon: GraduationCap },
]

const THERAPIST_SECONDARY_NAV = [
  { to: '/therapist/profile', label: 'Hồ sơ', icon: UserIcon },
  { to: '/therapist/crypto-setup', label: 'Khóa bảo mật (E2E)', icon: KeyRound },
  { to: '/therapist/notifications', label: 'Thông báo & Email', icon: Bell },
  { to: '/therapist/delete-account', label: 'Xóa tài khoản', icon: Trash2 },
]

// Admin: gom 17 items vào 5 group theo workflow vận hành (tránh sidebar
// phẳng quá dài, khó scan). Items thuộc cùng 1 domain nằm cùng group.
const ADMIN_NAV_GROUPS = [
  {
    id: 'overview',
    label: 'Tổng quan',
    icon: LayoutDashboard,
    children: [
      { to: '/admin/dashboard', label: 'Bảng điều khiển', icon: LayoutDashboard },
      { to: '/admin/stats', label: 'Số liệu nền tảng', icon: BarChart3 },
      { to: '/admin/alerts', label: 'Cảnh báo', icon: AlertTriangle },
    ],
  },
  {
    id: 'people',
    label: 'Con người',
    icon: Users,
    children: [
      { to: '/admin/users', label: 'Người dùng', icon: Users },
      { to: '/admin/counselors', label: 'Duyệt TVV', icon: CheckCircle },
      { to: '/admin/crisis-resources', label: 'Hotline khẩn cấp', icon: Phone },
    ],
  },
  {
    id: 'content',
    label: 'Nội dung',
    icon: Newspaper,
    children: [
      { to: '/admin/articles', label: 'Bài viết', icon: Newspaper },
      { to: '/admin/faq', label: 'FAQ', icon: HelpCircle },
      { to: '/admin/home-videos', label: 'Video giới thiệu', icon: Play },
      { to: '/admin/how-it-works', label: 'Quy trình', icon: ListOrdered },
      { to: '/admin/library', label: 'Thư viện', icon: Library },
    ],
  },
  {
    id: 'partner',
    label: 'Đối tác & Tiếp thị',
    icon: Handshake,
    children: [
      { to: '/admin/courses', label: 'Chương trình giảng dạy (mẫu)', icon: GraduationCap },
      {
        to: '/admin/courses-marketing',
        label: 'Chương trình giảng dạy (landing)',
        icon: GraduationCap,
      },
      { to: '/admin/question-bank', label: 'Ngân hàng câu hỏi', icon: Library },
      { to: '/admin/partners', label: 'Đối tác', icon: Handshake },
      { to: '/admin/testimonials', label: 'Cảm nhận', icon: Quote },
    ],
  },
  {
    id: 'ops',
    label: 'Vận hành',
    icon: ListChecks,
    children: [
      { to: '/admin/sessions', label: 'Phiên', icon: ListChecks },
      { to: '/admin/reports', label: 'Báo cáo', icon: BarChart3 },
      { to: '/admin/audit-logs', label: 'Nhật ký hệ thống', icon: ScrollText },
      { to: '/admin/audit-stats', label: 'Phân tích số liệu', icon: BarChart3 },
    ],
  },
  {
    id: 'system',
    label: 'Vận hành hệ thống',
    icon: Activity,
    children: [
      { to: '/admin/monitoring', label: 'Giám sát hệ thống', icon: Activity },
      { to: '/admin/rate-limit', label: 'Giới hạn tần suất', icon: ScrollText },
    ],
  },
]

// Supervisor: mỗi mục là một câu hỏi nghiệp vụ riêng — xem
// `shared/constants/supervisorNav.js` cho lý do từng mục.

// Lookup theo role — trả về shape phù hợp với từng shell.
// - Client: { topLevel, groups, secondary } — top-nav chia thành Dashboard
//   đứng riêng + 3 mega-group hover xổ sub-items; secondary vào avatar.
// - Staff:  { core, secondary } — sidebar liệt kê phẳng core items;
//   secondary vào avatar dropdown.
const ROLE_NAV = {
  client: {
    topLevel: CLIENT_TOP_LEVEL_NAV,
    groups: CLIENT_NAV_GROUPS,
    secondary: CLIENT_SECONDARY_NAV,
  },
  therapist: { core: THERAPIST_CORE_NAV, secondary: THERAPIST_SECONDARY_NAV },
  supervisor: { core: SUPERVISOR_CORE_NAV, secondary: [] },
  admin: { groups: ADMIN_NAV_GROUPS, secondary: [] },
}

/**
 * @file DashboardShell — role-based layout.
 * - Client: 569 sub-header pattern (top bar với greeting, no sidebar)
 * - Staff (therapist/supervisor/admin): 607 glass sidebar với 3D tilt on hover
 *
 * Navigation được tách 2 lớp để tránh "nhồi" items vào shell:
 * - CORE: items trong luồng nghiệp vụ chính — hiển thị trong shell.
 * - SECONDARY: items cấu hình tài khoản / bảo mật — vào
 *   <UserAvatarDropdown /> ở góc phải header (cả desktop lẫn mobile drawer).
 */
export function DashboardShell({ role }) {
  const navigate = useNavigate()
  const logout = useLogout()
  // Đọc từ store để component re-render khi user đổi (đăng nhập/đăng xuất),
  // thay vì đọc localStorage một lần rồi giữ giá trị cũ.
  const user = useAuthStore((s) => s.user)
  const nav = ROLE_NAV[role] || { core: [], secondary: [] }
  const isStaff = role === 'therapist' || role === 'supervisor' || role === 'admin'

  // Lọc nav items theo `scope`:
  //  - 'active-thread' chỉ hiển thị khi counselor đang chat với 1 thread (vd
  //    "Chương trình giảng dạy" — không có client = không có ngữ cảnh để giao chương trình giảng dạy).
  //  - thiếu `scope` → luôn hiện.
  const activeThread = useActiveThreadStore((s) => s.activeThread)
  const hasActiveThread = !!activeThread
  const filteredCore = (nav.core || []).filter((item) => {
    if (item.scope === 'active-thread' && !hasActiveThread) return false
    return true
  })

  const handleLogout = () => {
    // `mutate` chạy bất đồng bộ nhưng `onSettled` đã xoá store, nên chuyển
    // trang ngay là an toàn (điều hướng không phụ thuộc kết quả mạng).
    logout.mutate()
    navigate('/login', { replace: true })
  }

  if (!isStaff) {
    return (
      <ClientDashboardShell
        role={role}
        topLevelItems={nav.topLevel || []}
        navGroups={nav.groups || []}
        secondaryItems={nav.secondary}
        user={user}
        onLogout={handleLogout}
      />
    )
  }
  return (
    <StaffDashboardShell
      role={role}
      coreItems={filteredCore}
      navGroups={nav.groups}
      secondaryItems={nav.secondary}
      user={user}
      onLogout={handleLogout}
    />
  )
}

/* =====================================================================
   CLIENT SHELL — 569 Edu Meeting sub-header pattern
   ===================================================================== */

/**
 * Hook trả badge trạng thái cho 2 link đặc biệt (intake / screening).
 * Dùng `usePhq9History` (đã có ở useClinical.js) làm signal duy nhất vì:
 *   - Intake: ghi 1 record PHQ-9 cuối bước 2 (xem ClientIntakePage.jsx
 *     hàm `advanceFromPhq9`).
 *   - Screening: ghi thêm record mỗi lần đo lại.
 * Nếu user đã làm intake → badge "Đã làm dd/mm". Nếu chưa → "Mới".
 *
 * @param {string} source — 'intake' | 'screening'
 * @returns {{label: string, tone: 'success'|'warn'|'muted'} | null}
 */
function useNavStatus(source) {
  const { data, isLoading } = usePhq9History()
  if (isLoading) return null
  const history = data?.phq9 || []
  if (source === 'intake') {
    // Intake coi như "đã làm" khi user có ≥ 1 record PHQ-9.
    if (history.length === 0) return { label: 'Mới', tone: 'warn' }
    const latest = history[0]
    return {
      label: `Đã làm ${formatDateShort(latest.assessedAt)}`,
      tone: 'success',
    }
  }
  if (source === 'screening') {
    if (history.length === 0) {
      return { label: 'Chưa có dữ liệu', tone: 'muted' }
    }
    if (history.length === 1) {
      return {
        label: `1 lần đo · ${formatDateShort(history[0].assessedAt)}`,
        tone: 'muted',
      }
    }
    return {
      label: `${history.length} lần đo · mới ${formatDateShort(history[0].assessedAt)}`,
      tone: 'success',
    }
  }
  return null
}

/** Format ISO date → "dd/mm" (bỏ năm cho gọn). */
function formatDateShort(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getDate()}/${d.getMonth() + 1}`
}

const STATUS_TONE_CLASS = {
  success: 'bg-emerald-500/95 text-white',
  warn: 'bg-amber-400 text-amber-950',
  muted: 'bg-[var(--color-surface-2)] text-[var(--color-muted)]',
}

/**
 * NavLink client có tooltip (`title`) + badge trạng thái inline.
 * Tự detect active state qua `useMatch` (1 import nhỏ, không phụ thuộc
 * react-router render-prop). Tách ra để dùng chung cho top nav và mobile.
 *
 * @param {object} props
 * @param {{to: string, label: string, shortLabel?: string, icon: any,
 *   description?: string, statusSource?: string}} props.item
 * @param {'horizontal'|'mobile'} props.variant
 */
function ClientNavLink({ item, variant, onNavigate }) {
  const Icon = item.icon
  const status = useNavStatus(item.statusSource)
  // match cả path chính và path con (vd /client/intake/* cũng active).
  const isActive = useMatch({ path: item.to, end: true }) != null
  const labelText = variant === 'mobile' && item.shortLabel ? item.shortLabel : item.label
  const tooltip = item.description
  // Active = quiet tint (brand-50/brand-700, 7.9:1). The page content is the
  // hero; navigation should say "you are here" without shouting.
  const baseClass =
    variant === 'mobile'
      ? 'flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-[15px] font-medium transition-[background-color,transform] duration-150 active:scale-[0.98]'
      : 'flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97]'
  const stateClass = isActive
    ? 'bg-slate-900/[0.06] text-slate-900'
    : variant === 'mobile'
      ? 'text-[var(--color-text)] hover:bg-slate-900/5'
      : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900'

  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      title={tooltip}
      aria-label={tooltip ? `${labelText} — ${tooltip}` : undefined}
      className={cn(baseClass, stateClass)}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="whitespace-nowrap">{labelText}</span>
      {status && variant === 'horizontal' && (
        <span
          className={cn(
            'ml-1 hidden rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none xl:inline-flex',
            STATUS_TONE_CLASS[status.tone],
          )}
        >
          {status.label}
        </span>
      )}
      {status && variant === 'mobile' && (
        <span
          className={cn(
            'ml-auto rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none',
            STATUS_TONE_CLASS[status.tone],
          )}
        >
          {status.label}
        </span>
      )}
    </NavLink>
  )
}

function ClientDashboardShell({ role, topLevelItems, navGroups, secondaryItems, user, onLogout }) {
  return (
    <div className="flex h-screen flex-col bg-[var(--color-bg)]">
      {/* One translucent bar (Apple toolbar): brand, navigation, account. The
          greeting lives in the page hero, not in a second strip of chrome. */}
      <header className="cbt-bar sticky top-0 z-40">
        <div className="mx-auto flex h-12 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <NavLink
            to={ROLE_HOME_PATH[role]}
            className="flex shrink-0 items-center transition-opacity duration-150 active:opacity-60"
            aria-label="MIND — Trang chính"
          >
            <img
              src="/images/header-logo.png"
              alt=""
              className="h-7 w-auto"
              width="120"
              height="32"
            />
          </NavLink>
          {/* Dashboard + 5 MegaMenu cần ~800px; dưới lg dùng menu mobile để
              nav không đè lên avatar ở màn hình tablet. */}
          <nav
            className="hidden min-w-0 flex-1 items-center gap-0.5 lg:flex"
            aria-label="Điều hướng chính"
          >
            {topLevelItems.map((item) => (
              <ClientNavLink key={item.to} item={item} variant="horizontal" />
            ))}
            {navGroups.map((group) => (
              <MegaMenu key={group.id} group={group} parentPath="/client" />
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            {/* Thiết lập tài khoản và thao tác phụ nằm trong menu avatar. */}
            <UserAvatarDropdown
              user={user}
              role={role}
              items={secondaryItems}
              onLogout={onLogout}
              variant="header"
            />
            <ClientMobileMenu
              topLevelItems={topLevelItems}
              navGroups={navGroups}
              secondaryItems={secondaryItems}
              onLogout={onLogout}
            />
          </div>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex min-h-0 flex-1 flex-col px-4 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

/**
 * MobileNavGroup — group header + children có thể collapse. Dùng trong mobile
 * drawer (Client + Staff) để menu không bị "dàn trải" — chỉ hiện children khi
 * user bấm vào header.
 *
 * - Mặc định đóng.
 * - Auto-open nếu group chứa route đang active (UX: user luôn thấy context).
 * - Khi user click 1 child link → đóng drawer (UX: navigate mượt, không kẹt menu).
 */
function MobileNavGroup({ group, renderItem, onNavigate }) {
  const GroupIcon = group.icon
  const childrenPaths = group.children.map((c) => c.to)
  const hasActiveChild = childrenPaths.some(
    (to) =>
      typeof window !== 'undefined' &&
      (window.location.pathname === to || window.location.pathname.startsWith(to + '/')),
  )
  const [open, setOpen] = useState(Boolean(hasActiveChild))
  return (
    <div className="mb-3 last:mb-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          'flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors',
          open
            ? 'bg-[var(--color-surface-2)] text-[var(--color-text)]'
            : 'text-[var(--color-muted)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]',
        )}
      >
        {GroupIcon ? <GroupIcon className="h-3.5 w-3.5" /> : null}
        <span className="flex-1">{group.label}</span>
        <ChevronDown
          className={cn('h-3.5 w-3.5 transition-transform duration-200', open && 'rotate-180')}
        />
      </button>
      {open && (
        <nav className="mt-1 flex flex-col gap-1 pl-1">
          {group.children.map((item) => {
            const rendered = renderItem(item, onNavigate)
            return <div key={item.to}>{rendered}</div>
          })}
        </nav>
      )}
    </div>
  )
}

function ClientMobileMenu({ topLevelItems, navGroups, secondaryItems, onLogout }) {
  return (
    <details className="lg:hidden [&_summary::-webkit-details-marker]:hidden">
      <summary
        aria-label="Mở menu"
        className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full text-slate-700 transition-[background-color,transform] duration-150 hover:bg-slate-900/5 active:scale-[0.94]"
      >
        <Menu className="h-5 w-5" />
      </summary>
      <div className="absolute inset-x-2 top-full z-50 mt-1 max-h-[calc(100vh-4rem)] origin-top animate-slide-down-fade overflow-y-auto rounded-3xl bg-white/90 p-3 shadow-[0_16px_48px_rgba(0,0,0,0.16)] ring-1 ring-black/5 backdrop-blur-2xl backdrop-saturate-150">
        {/* Header — gợi ý bấm group để mở rộng */}
        <div className="mb-3 flex items-center justify-between border-b border-[var(--color-border)] pb-2">
          <span className="px-3 text-xs font-semibold text-[var(--color-muted)]">
            Menu · bấm group để mở rộng
          </span>
          <button
            type="button"
            aria-label="Đóng menu"
            onClick={(e) => {
              e.preventDefault()
              e.currentTarget.closest('details')?.removeAttribute('open')
            }}
            className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-[var(--color-surface-2)]"
          >
            <X className="h-4 w-4 text-[var(--color-muted)]" />
          </button>
        </div>
        {/* Section "Chính" — top-level items trước (vd Dashboard) */}
        {topLevelItems.length > 0 && (
          <>
            <div className="mb-1 px-3 text-xs font-semibold text-[var(--color-muted)]">Chính</div>
            <nav className="flex flex-col gap-1">
              {topLevelItems.map((item) => (
                <ClientNavLink
                  key={item.to}
                  item={item}
                  variant="mobile"
                  onNavigate={() => document.querySelector('details[open] summary')?.click()}
                />
              ))}
            </nav>
            <div className="my-2 h-px bg-[var(--color-border)]" />
          </>
        )}

        {/* Mega-groups — collapse: chỉ hiện children khi user bấm header */}
        {navGroups.map((group) => (
          <MobileNavGroup
            key={group.id}
            group={group}
            renderItem={(item, onNavigate) => (
              <ClientNavLink item={item} variant="mobile" onNavigate={onNavigate} />
            )}
            onNavigate={() => document.querySelector('details[open] summary')?.click()}
          />
        ))}

        {/* Section "Tài khoản" — chỉ hiện nếu có secondary items */}
        {secondaryItems.length > 0 && (
          <>
            <div className="my-2 h-px bg-[var(--color-border)]" />
            <div className="mb-1 px-3 text-xs font-semibold text-[var(--color-muted)]">
              Tài khoản
            </div>
            <nav className="flex flex-col gap-1">
              {secondaryItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => document.querySelector('details[open] summary')?.click()}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium',
                        isActive
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-[var(--color-text)] hover:bg-[var(--color-surface-2)]',
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                )
              })}
            </nav>
          </>
        )}

        {/* Logout */}
        <div className="my-2 h-px bg-[var(--color-border)]" />
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <LogOut className="h-4 w-4" /> Đăng xuất
        </button>
      </div>
    </details>
  )
}

/* =====================================================================
   STAFF SHELL — 607 Glass Admin pattern (sidebar glassmorphism)
   ===================================================================== */
/**
 * NavLink trong staff shell. Dùng `useMatch` để detect active state kể cả
 * khi trùng sub-path. Tách ra để dùng chung cho sidebar và mobile drawer.
 */
function StaffNavLink({ item, depth = 0, onNavigate }) {
  const Icon = item.icon
  const isActive = useMatch({ path: item.to, end: true }) != null
  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      className={({ isActive: navActive }) =>
        cn(
          'group flex min-h-10 items-center gap-3 rounded-xl text-sm font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.98]',
          depth > 0 ? 'py-2 pl-9 pr-3 text-[13px]' : 'px-3 py-2.5',
          navActive || isActive
            ? 'bg-brand-600 text-white shadow-sm'
            : 'text-slate-700 hover:bg-slate-900/5 hover:text-slate-900',
        )
      }
    >
      <Icon className={cn('shrink-0', depth > 0 ? 'h-3.5 w-3.5' : 'h-4 w-4')} />
      <span>{item.label}</span>
    </NavLink>
  )
}

/**
 * NavGroup có thể collapse. Mặc định đóng — tự động mở group chứa route
 * hiện tại (UX: user luôn thấy context của trang đang xem). State lưu trong
 * `Set` để user có thể mở nhiều group cùng lúc nếu muốn.
 *
 * @param {{id: string, label: string, icon: any, children: Array}} props.group
 */
function CollapsibleNavGroup({ group }) {
  const GroupIcon = group.icon
  const childrenPaths = group.children.map((c) => c.to)
  const hasActiveChild = childrenPaths.some(
    (to) => window.location.pathname === to || window.location.pathname.startsWith(to + '/'),
  )
  const [openGroups, setOpenGroups] = useState(() => new Set(hasActiveChild ? [group.id] : []))
  const isOpen = openGroups.has(group.id)
  const toggle = () => {
    setOpenGroups((prev) => {
      const next = new Set(prev)
      if (next.has(group.id)) next.delete(group.id)
      else next.add(group.id)
      return next
    })
  }
  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--color-muted)] transition-[background-color,color,transform] duration-150 hover:bg-slate-900/5 hover:text-[var(--color-text)] active:scale-[0.98]"
      >
        {GroupIcon ? <GroupIcon className="h-3.5 w-3.5" /> : null}
        <span className="flex-1">{group.label}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 transition-transform duration-200',
            isOpen ? 'rotate-0' : '-rotate-90',
          )}
        />
      </button>
      {isOpen && (
        <div className="mt-0.5 space-y-0.5">
          {group.children.map((item) => (
            <StaffNavLink key={item.to} item={item} depth={1} />
          ))}
        </div>
      )}
    </div>
  )
}

function StaffDashboardShell({ role, coreItems, navGroups, secondaryItems, user, onLogout }) {
  // Admin render dạng groups; therapist/supervisor render flat core.
  const isGrouped = Array.isArray(navGroups) && navGroups.length > 0
  return (
    <div className="flex h-screen bg-[var(--color-bg)]">
      {/* Sidebar glassmorphism (607 pattern) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-black/[0.06] bg-slate-50/90 backdrop-blur-xl backdrop-saturate-150 md:flex md:flex-col">
        <div className="px-5 pb-3 pt-5">
          <NavLink
            to={ROLE_HOME_PATH[role]}
            className="flex items-center justify-between gap-3"
            aria-label="MIND — Trang chính"
          >
            <img
              src="/images/header-logo.png"
              alt=""
              className="h-8 w-auto"
              width="120"
              height="32"
            />
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
              {ROLE_LABELS[role]}
            </span>
          </NavLink>
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          {isGrouped ? (
            <div className="space-y-1">
              {navGroups.map((group) => (
                <CollapsibleNavGroup key={group.id} group={group} />
              ))}
            </div>
          ) : (
            <div className="space-y-1">
              {coreItems.map((item) => (
                <StaffNavLink key={item.to} item={item} depth={0} />
              ))}
            </div>
          )}
        </nav>
        {/* User card cuối sidebar → giờ dùng UserAvatarDropdown 'sidebar' variant.
            Click avatar để mở dropdown chứa secondary items + logout. */}
        <div className="border-t border-black/[0.06] p-3">
          <UserAvatarDropdown
            user={user}
            role={role}
            items={secondaryItems}
            onLogout={onLogout}
            variant="sidebar"
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="cbt-bar sticky top-0 z-40 flex h-12 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <StaffMobileMenu
              coreItems={coreItems}
              navGroups={navGroups}
              secondaryItems={secondaryItems}
              onLogout={onLogout}
              role={role}
            />
            <h2 className="text-base font-semibold text-[var(--color-text)] md:hidden">
              {ROLE_LABELS[role]}
            </h2>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {/* Desktop: hiển thị tên + avatar dropdown ở header. Trên mobile
                avatar chính đã nằm trong sidebar (biến mất khi md:flex ẩn),
                nên cần thêm 1 avatar nữa để user luôn truy cập được menu. */}
            <span className="hidden text-sm text-[var(--color-muted)] md:inline">
              {user?.fullName}
            </span>
            <div className="md:hidden">
              <UserAvatarDropdown
                user={user}
                role={role}
                items={secondaryItems}
                onLogout={onLogout}
                variant="header"
              />
            </div>
            <div className="hidden md:block">
              <UserAvatarDropdown
                user={user}
                role={role}
                items={secondaryItems}
                onLogout={onLogout}
                variant="header"
              />
            </div>
          </div>
        </header>
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="flex min-h-0 flex-1 flex-col px-4 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

function StaffMobileMenu({ coreItems, navGroups, secondaryItems, onLogout, role }) {
  const isGrouped = Array.isArray(navGroups) && navGroups.length > 0
  return (
    <details className="md:hidden [&_summary::-webkit-details-marker]:hidden">
      <summary
        aria-label="Mở menu"
        className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full text-slate-700 transition-[background-color,transform] duration-150 hover:bg-slate-900/5 active:scale-[0.94]"
      >
        <Menu className="h-5 w-5" />
      </summary>
      <div className="fixed inset-y-0 left-0 z-50 w-72 animate-slide-down-fade overflow-y-auto rounded-r-3xl bg-white/90 p-4 shadow-[0_16px_48px_rgba(0,0,0,0.18)] ring-1 ring-black/5 backdrop-blur-2xl backdrop-saturate-150">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <img
              src="/images/header-logo.png"
              alt="MIND"
              className="h-8 w-auto"
              width="146"
              height="36"
            />
            <div className="inline-block w-fit rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
              {ROLE_LABELS[role]}
            </div>
          </div>
          <button
            type="button"
            aria-label="Đóng menu"
            onClick={(e) => {
              e.preventDefault()
              e.currentTarget.closest('details')?.removeAttribute('open')
            }}
            className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-[var(--color-surface-2)]"
          >
            <X className="h-5 w-5 text-[var(--color-muted)]" />
          </button>
        </div>

        {/* Section "Chính" — admin render groups (collapsible), therapist/supervisor render flat. */}
        {isGrouped
          ? navGroups.map((group) => (
              <MobileNavGroup
                key={group.id}
                group={group}
                renderItem={(item, onNavigate) => (
                  <StaffNavLink item={item} depth={0} onNavigate={onNavigate} />
                )}
                onNavigate={() => document.querySelector('details[open] summary')?.click()}
              />
            ))
          : coreItems.map((item) => (
              <StaffNavLink
                key={item.to}
                item={item}
                depth={0}
                onNavigate={() => document.querySelector('details[open] summary')?.click()}
              />
            ))}

        {/* Section "Tài khoản" — chỉ hiện nếu có secondary items */}
        {secondaryItems.length > 0 && (
          <>
            <div className="my-3 h-px bg-[var(--color-border)]" />
            <div className="mb-1 px-3 text-xs font-semibold text-[var(--color-muted)]">
              Tài khoản
            </div>
            <nav className="flex flex-col gap-1">
              {secondaryItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => document.querySelector('details[open] summary')?.click()}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium',
                        isActive
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-[var(--color-text)] hover:bg-[var(--color-surface-2)]',
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                )
              })}
            </nav>
          </>
        )}

        {/* Logout */}
        <div className="my-3 h-px bg-[var(--color-border)]" />
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <LogOut className="h-4 w-4" /> Đăng xuất
        </button>
      </div>
    </details>
  )
}
