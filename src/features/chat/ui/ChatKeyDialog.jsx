/**
 * @file ChatKeyDialog — trung tâm quản lý khoá E2E ngay trong khung chat.
 *
 * Gộp toàn bộ thao tác khoá vào 1 chỗ thay vì các trang riêng:
 * - Thiết lập khoá lần đầu (khi chưa có khoá).
 * - Mở khoá vault (sau reload — private key chưa ở trong RAM).
 * - Khôi phục bằng 12 từ (mất thiết bị).
 * - Xoay khoá.
 *
 * Mở từ nút "Khoá E2E" ở header khung chat hoặc từ banner nhắc thiết lập.
 *
 * @see features/chat/ui/ChatKeySetupFlow.jsx
 * @see features/chat/ui/ChatKeyRecoveryFlow.jsx
 * @see features/chat/ui/ChatKeyRotationFlow.jsx
 */
import { KeyRound, Lock, RefreshCw, ShieldAlert } from 'lucide-react'
import { useState } from 'react'

import { ChatKeyRecoveryFlow } from './ChatKeyRecoveryFlow'
import { ChatKeyRotationFlow } from './ChatKeyRotationFlow'
import { ChatKeySetupFlow } from './ChatKeySetupFlow'
import { ChatUnlockGate } from './ChatUnlockGate'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui'
import { useE2EKeyStatus } from '@/features/chat/data/useE2EKeyStatus'
import { cn } from '@/lib/utils'

/** @typedef {'setup'|'unlock'|'recover'|'rotate'} KeyTab */

/**
 * @param {Object} props
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {string} props.userId
 * @param {() => void} props.onKeyReady — gọi khi khoá sẵn sàng (refresh strategy).
 */
export function ChatKeyDialog({ open, onOpenChange, userId, onKeyReady }) {
  const { state, refresh } = useE2EKeyStatus(userId)
  const [tab, setTab] = useState(/** @type {KeyTab|null} */ (null))

  const status = state.status
  const defaultTab = status === 'none' ? 'setup' : status === 'locked' ? 'unlock' : 'rotate'
  // Tab hiện tại. `null` = chưa người dùng chọn → dùng tab mặc định theo trạng
  // thái khoá. Hành động "ghi" tab (vd vừa thiết lập xong) chạy trong event
  // handler, không đụng effect, nên không gây cascading render.
  const activeTab = tab ?? defaultTab

  function handleReady(pinnedTab) {
    if (pinnedTab) setTab(/** @type {KeyTab} */ (pinnedTab))
    refresh()
    onKeyReady?.()
  }

  // Tab hiển thị bám theo trạng thái khoá, nhưng vẫn giữ tab đang mở để không
  // biến mất ngay khi trạng thái đổi (ví dụ vừa thiết lập xong).
  const tabs = [
    ...(status === 'none' || activeTab === 'setup'
      ? [{ id: 'setup', label: 'Thiết lập', icon: ShieldAlert }]
      : []),
    ...(status === 'locked' || activeTab === 'unlock'
      ? [{ id: 'unlock', label: 'Mở khoá', icon: Lock }]
      : []),
    { id: 'recover', label: 'Khôi phục', icon: KeyRound },
    ...(status !== 'none' ? [{ id: 'rotate', label: 'Xoay khoá', icon: RefreshCw }] : []),
  ]

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setTab(null)
        onOpenChange(next)
      }}
    >
      <DialogContent className="max-w-lg" data-testid="chat-key-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-brand-600" aria-hidden="true" />
            Khoá mã hoá E2E
          </DialogTitle>
          <DialogDescription>
            Tin nhắn của bạn được mã hoá đầu cuối. Khoá riêng chỉ nằm trên trình duyệt này.
          </DialogDescription>
        </DialogHeader>

        <div
          role="tablist"
          aria-label="Thao tác khoá E2E"
          className="flex gap-1 rounded-xl bg-slate-100 p-1"
        >
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setTab(/** @type {KeyTab} */ (id))}
              className={cn(
                'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-colors',
                activeTab === id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700',
              )}
              data-testid={`chat-key-tab-${id}`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div className="pt-1">
          {activeTab === 'setup' && (
            <ChatKeySetupFlow
              userId={userId}
              onDone={() => handleReady('setup')}
              onClose={() => onOpenChange(false)}
            />
          )}

          {activeTab === 'unlock' && (
            <div className="space-y-3">
              <p className="text-[12.5px] leading-relaxed text-slate-600">
                Khoá riêng đã được mã hoá trong trình duyệt này. Nhập mật khẩu bảo vệ để mở khoá cho
                phiên hiện tại.
              </p>
              <ChatUnlockGate userId={userId} onUnlocked={() => handleReady('unlock')} />
            </div>
          )}

          {activeTab === 'recover' && (
            <ChatKeyRecoveryFlow userId={userId} onDone={() => handleReady('recover')} />
          )}

          {activeTab === 'rotate' && (
            <ChatKeyRotationFlow
              userId={userId}
              onDone={() => handleReady('rotate')}
              onCancel={() => onOpenChange(false)}
            />
          )}
        </div>

        <p className="text-[11px] leading-relaxed text-slate-400">
          Không ai — kể cả máy chủ — đọc được nội dung tin nhắn. Giám sát viên được phân công chỉ
          truy cập được khi có uỷ quyền và mọi lần truy cập đều được ghi nhận.
        </p>
      </DialogContent>
    </Dialog>
  )
}
