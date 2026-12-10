/**
 * @file AdminRateLimitPage — bật/tắt rate-limit lúc chạy (general/auth/clinical/chat).
 *
 * Rate-limit MẶC ĐỊNH TẮT. Admin chỉ bật khi cần (đang bị brute-force, spam,
 * traffic bất thường) và nên đặt thời điểm tự tắt. Mỗi action ghi audit log +
 * cập nhật Redis + hot cache (xem
 * `api-cbt-portal-client/src/core/http/rateLimitConfig.ts`).
 *
 * Có 1 Dialog xác nhận cho mỗi thay đổi. Lý do bắt buộc (>= 5 ký tự).
 */
import { AlertTriangle, Loader2, Power } from 'lucide-react'
import { useState } from 'react'

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialSection,
  Input,
  Label,
  Switch,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { useRateLimitConfig, useToggleRateLimit } from '@/features/admin/data/useRateLimit'

const MIN_REASON_LENGTH = 5

/** Các limiter admin có thể bật. */
const LIMITERS = [
  {
    key: 'general',
    title: 'Chung (toàn API)',
    description:
      'Giới hạn mọi endpoint (ngưỡng mặc định 100 req / 15 phút). Bật khi cần chặn lưu lượng bất thường.',
    badge: 'Toàn hệ thống',
  },
  {
    key: 'auth',
    title: 'Đăng nhập (/auth/*)',
    description:
      'Chống brute-force đăng nhập (ngưỡng mặc định 10 req / 15 phút). Nên bật khi nghi ngờ bị dò mật khẩu.',
    badge: 'Bảo mật cao',
  },
  {
    key: 'clinical',
    title: 'Dữ liệu lâm sàng',
    description:
      'Giới hạn ghi đánh giá, thought record, mood log (ngưỡng mặc định 30 req / 15 phút). Bật khi có người spam lưu hàng loạt.',
    badge: 'Nhạy cảm',
  },
  {
    key: 'chat',
    title: 'Chat realtime',
    description:
      'Giới hạn tin nhắn socket mỗi người dùng (30 tin / phút). Bật khi có người gửi tin dồn dập.',
    badge: 'Realtime',
  },
]

const DEFAULT_STATE = {
  isEnabled: false,
  reason: null,
  changedBy: null,
  expiresAt: null,
  updatedAt: null,
}

function formatExpiresAt(epochMs) {
  if (!epochMs) return null
  return new Date(epochMs).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function AdminRateLimitPage() {
  const { data, isLoading } = useRateLimitConfig()
  const toggleMut = useToggleRateLimit()
  const [pending, setPending] = useState(null)
  const [reason, setReason] = useState('')
  const [expiresAtLocal, setExpiresAtLocal] = useState('')

  const handleCloseDialog = (open) => {
    if (!open) {
      setPending(null)
      setReason('')
      setExpiresAtLocal('')
    }
  }

  const handleToggle = async () => {
    if (!pending) return
    if (reason.trim().length < MIN_REASON_LENGTH) {
      notify.error('Lý do phải có ít nhất 5 ký tự (audit trail).')
      return
    }
    // datetime-local (YYYY-MM-DDTHH:mm) -> ISO UTC. Chỉ gửi khi đang bật.
    const expiresAtIso =
      pending.nextEnabled && expiresAtLocal ? new Date(expiresAtLocal).toISOString() : undefined

    try {
      await toggleMut.mutateAsync({
        key: pending.key,
        enabled: pending.nextEnabled,
        reason: reason.trim(),
        ...(expiresAtIso ? { expiresAt: expiresAtIso } : {}),
      })
      notify.success(
        pending.nextEnabled
          ? `Đã bật rate-limit "${pending.key}".`
          : `Đã tắt rate-limit "${pending.key}".`,
      )
      handleCloseDialog(false)
    } catch (err) {
      notify.error(err?.message || 'Không cập nhật được rate-limit.')
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Vận hành hệ thống"
        title="Rate"
        em="Limit"
        description="Mặc định tất cả đang tắt. Chỉ bật khi cần và nên đặt giờ tự tắt. Mỗi thao tác đều ghi audit log."
      />

      <EditorialCallout
        tone="amber"
        label="Lưu ý"
        message="Rate-limit đang tắt nghĩa là hệ thống không chặn spam hay brute-force. Hãy bật limiter phù hợp khi có dấu hiệu bất thường và đặt thời điểm tự tắt để không quên."
      />

      {isLoading ? (
        <EditorialEmpty eyebrow="Tải..." message="Đang lấy trạng thái rate-limit." />
      ) : (
        <div className="space-y-8">
          {LIMITERS.map((lim) => {
            const state = { ...DEFAULT_STATE, ...(data?.[lim.key] ?? {}) }
            return (
              <EditorialSection
                key={lim.key}
                eyebrow={lim.badge}
                title={lim.title}
                meta={state.isEnabled ? 'ĐANG BẬT' : 'Đang tắt'}
                animationDelay={120}
              >
                <p className="text-[14px] text-slate-600">{lim.description}</p>

                {state.isEnabled && (
                  <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-[13px] text-amber-900">
                    <div className="font-medium">Admin đang bật limiter này.</div>
                    {state.reason && (
                      <div className="mt-1">
                        Lý do: <strong>{state.reason}</strong>
                      </div>
                    )}
                    {state.changedBy && <div className="mt-1">Người bật: {state.changedBy}</div>}
                    <div className="mt-1">
                      {state.expiresAt
                        ? `Tự tắt lúc: ${formatExpiresAt(state.expiresAt)}`
                        : 'Không có giờ tự tắt, cần tắt thủ công.'}
                    </div>
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between gap-4">
                  <Label htmlFor={`switch-${lim.key}`} className="text-[14px] font-medium">
                    {state.isEnabled ? 'Tắt' : 'Bật'} rate-limit '{lim.key}'
                  </Label>
                  <Switch
                    id={`switch-${lim.key}`}
                    checked={state.isEnabled}
                    onCheckedChange={(next) =>
                      setPending({ key: lim.key, title: lim.title, nextEnabled: next })
                    }
                    disabled={toggleMut.isPending}
                    aria-label={`Bật rate-limit ${lim.key}`}
                  />
                </div>
              </EditorialSection>
            )
          })}
        </div>
      )}

      <Dialog open={!!pending} onOpenChange={handleCloseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              <AlertTriangle className="mr-2 inline h-4 w-4 text-amber-600" />
              {pending?.nextEnabled ? 'Bật' : 'Tắt'} rate-limit?
            </DialogTitle>
            <DialogDescription>
              {pending && (
                <>
                  Bạn đang <strong>{pending.nextEnabled ? 'BẬT' : 'TẮT'}</strong> limiter{' '}
                  <strong>{pending.key}</strong>. Hành động này sẽ:
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px]">
                    <li>Ghi audit log đầy đủ (lý do, thời gian, IP).</li>
                    <li>Áp dụng ngay cho toàn bộ Node instance (qua Redis cache).</li>
                    <li>
                      {pending.nextEnabled
                        ? 'Bắt đầu chặn request vượt ngưỡng, người dùng có thể nhận lỗi 429.'
                        : 'Ngừng chặn, về trạng thái mặc định.'}
                    </li>
                  </ul>
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="reason" required>
                Lý do (audit trail)
              </Label>
              <Input
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="vd: Đang bị dò mật khẩu từ nhiều IP"
                maxLength={500}
                required
              />
            </div>
            {pending?.nextEnabled && (
              <div className="space-y-1.5">
                <Label htmlFor="expiry">Tự tắt lúc (tuỳ chọn, ít nhất 1 phút nữa)</Label>
                <Input
                  id="expiry"
                  type="datetime-local"
                  value={expiresAtLocal}
                  onChange={(e) => setExpiresAtLocal(e.target.value)}
                />
                <p className="text-[12px] text-slate-500">
                  Để trống = giữ bật đến khi bạn tắt thủ công.
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleCloseDialog(false)}
              disabled={toggleMut.isPending}
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={handleToggle}
              disabled={toggleMut.isPending || reason.trim().length < MIN_REASON_LENGTH}
              variant={pending?.nextEnabled ? 'default' : 'outline'}
            >
              {toggleMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <Power className="h-4 w-4" />
              {pending?.nextEnabled ? 'Xác nhận bật' : 'Xác nhận tắt'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
