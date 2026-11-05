/**
 * @file EscrowDisclosureGate — màn hình công bố giám sát (escrow).
 *
 * ## Vì sao cần
 *
 * Trước lần chat mã hoá đầu-cuối ĐẦU TIÊN, user phải được thông báo rõ
 * rằng **giám sát viên được phân công** có thể đọc nội dung cuộc trò chuyện
 * (lớp compliance/escrow), và mọi lần truy cập đều được ghi nhận ký.
 *
 * Chấp nhận được lưu trên chính user (`users.escrow_disclosure_accepted_at`)
 * → chỉ hỏi 1 lần, không hỏi lại.
 *
 * ## Flow
 *
 * 1. `GET /account/escrow-disclosure` → `{ accepted, acceptedAt }`.
 * 2. Nếu `accepted` → không hiện gì (render null).
 * 3. Nếu chưa → hiện modal, chặn gửi tin cho tới khi user bấm "Đồng ý".
 * 4. `POST /account/escrow-disclosure` → ghi nhận + audit.
 */
import { AlertTriangle, Eye, Lock } from 'lucide-react'

import { ESCROW_DISCLOSURE_TEXT, useEscrowDisclosure } from '../data/escrowDisclosure.js'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

/**
 * Modal công bố giám sát — hiện TRƯỚC lần chat mã hoá đầu-cuối đầu tiên.
 *
 * @param {Object} props
 * @param {boolean} props.open — đang hiện hay không.
 * @param {() => Promise<boolean>} props.onAccept — xác nhận (ghi nhận server).
 * @param {string} [props.error] — lỗi hiển thị.
 * @param {boolean} [props.submitting] — đang gửi yêu cầu ghi nhận.
 */
export function EscrowDisclosureDialog({ open, onAccept, error, submitting = false }) {
  async function handleAccept() {
    await onAccept()
  }

  return (
    <Dialog open={open}>
      <DialogContent
        hideClose
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        data-testid="escrow-disclosure-dialog"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-brand-600" aria-hidden="true" />
            Thông báo về giám sát cuộc trò chuyện
          </DialogTitle>
          <DialogDescription className="pt-2 leading-relaxed">
            {ESCROW_DISCLOSURE_TEXT}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[13px] leading-relaxed text-amber-900">
          <div className="flex items-start gap-2">
            <Eye className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              Việc bạn đồng ý được ghi nhận một lần. Mọi lần giám sát viên truy cập nội dung cuộc
              trò chuyện đều bị ghi vào nhật ký kiểm tra.
            </p>
          </div>
        </div>

        {error && (
          <p className="text-[13px] font-medium text-destructive" role="alert">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button
            onClick={handleAccept}
            disabled={submitting}
            data-testid="escrow-disclosure-accept"
          >
            {submitting ? 'Đang lưu…' : 'Tôi đã hiểu và đồng ý'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Gate hoàn chỉnh: tự fetch trạng thái + hiện modal khi chưa chấp nhận.
 *
 * @param {Object} props
 * @param {boolean} props.enabled — bật/tắt (chỉ bật khi user đã đăng nhập).
 * @param {() => void} [props.onAccepted] — callback sau khi chấp nhận.
 */
export function EscrowDisclosureGate({ enabled, onAccepted }) {
  const { state, isLoading, error, accepting, accept } = useEscrowDisclosure(enabled)

  if (!enabled || isLoading || !state) return null
  if (state.accepted) return null

  return (
    <EscrowDisclosureDialog
      open
      error={error}
      submitting={accepting}
      onAccept={async () => {
        const ok = await accept()
        if (ok) onAccepted?.()
      }}
    />
  )
}

/**
 * Cảnh báo khi gửi tin mà chưa chấp nhận công bố — dùng cho unit test và
 * cho các màn hình không dùng Gate (ví dụ trang cố định).
 */
export function EscrowDisclosureWarning() {
  return (
    <p className="text-[12px] font-medium text-amber-700" data-testid="escrow-disclosure-warning">
      <AlertTriangle className="mr-1 inline h-3 w-3" aria-hidden="true" />
      Chưa xác nhận thông báo giám sát — tin nhắn sẽ không được gửi.
    </p>
  )
}
