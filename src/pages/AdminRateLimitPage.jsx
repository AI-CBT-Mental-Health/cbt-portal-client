/**
 * @file AdminRateLimitPage — runtime toggle rate-limit (general/auth/clinical).
 *
 * Admin có thể tạm thời tắt 1 trong 3 rate-limit khi incident, debug, hoặc
 * traffic spike. Mỗi action ghi audit log + update Redis + hot cache
 * (3-tier cache pattern, xem `api-cbt-portal-client/src/core/http/rateLimitConfig.ts`).
 *
 * Có 1 Dialog confirm cho mỗi action — vì đây là action phá hủy (tác động
 * toàn bộ API). Reason bắt buộc (>= 5 ký tự). Expiry optional.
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

/** 3 limiter đang được quản lý. */
const LIMITERS = [
  {
    key: 'general',
    title: 'Chung (toàn API)',
    description:
      'Áp dụng cho mọi endpoint (mặc định 100 req / 15 phút). Khi tắt, toàn bộ user có thể gọi nhiều request hơn bình thường.',
    badge: 'Default',
  },
  {
    key: 'auth',
    title: 'Auth (/auth/*)',
    description:
      'Chặn brute-force đăng nhập (mặc định 10 req / 15 phút). Khi tắt, có thể bị tấn công credential stuffing — chỉ tắt khi cần.',
    badge: 'Bảo mật cao',
  },
  {
    key: 'clinical',
    title: 'Clinical (ghi dữ liệu lâm sàng)',
    description:
      'Bảo vệ rate ghi PHQ-9, thought record, mood log (mặc định 30 req / 15 phút). Khi tắt, client có thể spam save hàng loạt.',
    badge: 'Nhạy cảm',
  },
]

function formatExpiresAt(epochMs) {
  if (!epochMs) return null
  const d = new Date(epochMs)
  return d.toLocaleString('vi-VN', {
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
  /** Form state cho Dialog. */
  const [reason, setReason] = useState('')
  const [expiresAtLocal, setExpiresAtLocal] = useState('')

  // Reset form khi đóng Dialog (cancel hoặc thành công).
  const handleCloseDialog = (open) => {
    if (!open) {
      setPending(null)
      setReason('')
      setExpiresAtLocal('')
    }
  }

  const handleToggle = async () => {
    if (!pending) return
    if (reason.trim().length < 5) {
      notify.error('Lý do phải có ít nhất 5 ký tự (audit trail).')
      return
    }
    // Convert datetime-local (YYYY-MM-DDTHH:mm) sang ISO UTC.
    const expiresAtIso =
      expiresAtLocal && expiresAtLocal.length > 0
        ? new Date(expiresAtLocal).toISOString()
        : undefined

    try {
      await toggleMut.mutateAsync({
        key: pending.key,
        enabled: pending.nextEnabled,
        reason: reason.trim(),
        ...(expiresAtIso ? { expiresAt: expiresAtIso } : {}),
      })
      notify.success(
        pending.nextEnabled
          ? `Đã tắt ${pending.key} rate-limit.`
          : `Đã bật lại ${pending.key} rate-limit.`,
      )
      setPending(null)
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
        description="Tạm thời tắt / bật rate-limit cho 3 nhóm route. Mỗi thao tác đều ghi audit log."
      />

      <EditorialCallout
        tone="amber"
        label="Cẩn thận"
        message="Tắt rate-limit sẽ mở cửa cho tấn công brute-force / spam. Chỉ tắt trong thời gian ngắn (incident, debug, deploy). Bật lại ngay khi xong. Tự động re-enable nếu đặt expiry hơn 1 phút."
      />

      {isLoading ? (
        <EditorialEmpty eyebrow="Tải..." message="Đang lấy trạng thái rate-limit." />
      ) : (
        <div className="space-y-8">
          {LIMITERS.map((lim) => {
            const state = data?.[lim.key] ?? {
              isDisabled: false,
              disabledReason: null,
              disabledBy: null,
              expiresAt: null,
              updatedAt: null,
            }
            return (
              <EditorialSection
                key={lim.key}
                eyebrow={lim.badge}
                title={lim.title}
                meta={state.isDisabled ? 'ĐANG TẮT' : 'Đang bật'}
                animationDelay={120}
              >
                <p className="text-[14px] text-slate-600">{lim.description}</p>

                {state.isDisabled && (
                  <div className="mt-4 rounded-md border border-rose-300 bg-rose-50 p-3 text-[13px] text-rose-900">
                    <div className="font-medium">Đang được tắt bởi admin.</div>
                    {state.disabledReason && (
                      <div className="mt-1">
                        Lý do: <strong>{state.disabledReason}</strong>
                      </div>
                    )}
                    {state.disabledBy && (
                      <div className="mt-1">Người tắt: {state.disabledBy}</div>
                    )}
                    {state.expiresAt && (
                      <div className="mt-1">
                        Tự bật lại lúc: {formatExpiresAt(state.expiresAt)}
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between gap-4">
                  <Label
                    htmlFor={`switch-${lim.key}`}
                    className="text-[14px] font-medium"
                  >
                    {state.isDisabled ? 'Bật lại' : 'Tạm tắt'} rate-limit '{lim.key}'
                  </Label>
                  <Switch
                    id={`switch-${lim.key}`}
                    checked={state.isDisabled}
                    onCheckedChange={(next) =>
                      setPending({
                        key: lim.key,
                        title: lim.title,
                        nextEnabled: next,
                        wasDisabled: state.isDisabled,
                      })
                    }
                    disabled={toggleMut.isPending}
                    aria-label={`Toggle ${lim.key} rate-limit`}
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
              {pending?.nextEnabled ? 'Tắt' : 'Bật lại'} rate-limit?
            </DialogTitle>
            <DialogDescription>
              {pending && (
                <>
                  Bạn đang <strong>{pending.nextEnabled ? 'TẮT' : 'BẬT LẠI'}</strong>{' '}
                  limiter <strong>{pending.key}</strong>. Hành động này sẽ:
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px]">
                    <li>Ghi audit log đầy đủ (lý do, thời gian, IP).</li>
                    <li>Áp dụng ngay cho toàn bộ Node instance (qua Redis cache).</li>
                    <li>
                      {pending.nextEnabled
                        ? 'Mở cửa cho spam/brute-force trong khoảng thời gian tắt.'
                        : 'Khôi phục trạng thái bình thường.'}
                    </li>
                  </ul>
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="reason">Lý do * (audit trail)</Label>
              <Input
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="vd: Incident deploy Q4, cần tắt trong 5 phút"
                maxLength={500}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="expiry">Tự bật lại lúc (optional, ít nhất 1 phút)</Label>
              <Input
                id="expiry"
                type="datetime-local"
                value={expiresAtLocal}
                onChange={(e) => setExpiresAtLocal(e.target.value)}
              />
              <p className="text-[12px] text-slate-500">
                Để trống = tự bật lại bằng tay qua UI.
              </p>
            </div>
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
              disabled={
                toggleMut.isPending ||
                reason.trim().length < 5
              }
              variant={pending?.nextEnabled ? 'destructive' : 'default'}
            >
              {toggleMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <Power className="h-4 w-4" />
              {pending?.nextEnabled ? 'Xác nhận tắt' : 'Xác nhận bật lại'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
