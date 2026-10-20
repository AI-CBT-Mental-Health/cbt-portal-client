/**
 * @file AdminRateLimitPage — runtime toggle rate-limit (general/auth/clinical).
 *
 * Admin co the tam thoi tat 1 trong 3 rate-limit khi incident, debug, hoac
 * traffic spike. Moi action ghi audit log + update Redis + hot cache
 * (3-tier cache pattern, xem `api-cbt-portal-client/src/core/http/rateLimitConfig.ts`).
 *
 * Co 1 Dialog confirm cho moi action — vi day la action pha huy (tac dong
 * toan bo API). Reason bat buoc (>= 5 ky tu). Expiry optional.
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

/** 3 limiter dang duoc quan ly. */
const LIMITERS = [
  {
    key: 'general',
    title: 'Chung (toan API)',
    description:
      'Ap dung cho moi endpoint (default 100 req / 15 phut). Khi tat, toan bo user co the goi nhieu request hon binh thuong.',
    badge: 'Default',
  },
  {
    key: 'auth',
    title: 'Auth (/auth/*)',
    description:
      'Chan brute-force dang nhap (default 10 req / 15 phut). Khi tat, co the bi tan cong credential stuffing — chi tat khi can.',
    badge: 'Bao mat cao',
  },
  {
    key: 'clinical',
    title: 'Clinical (ghi du lieu lam sang)',
    description:
      'Bao ve rate ghi PHQ-9, thought record, mood log (default 30 req / 15 phut). Khi tat, client co the spam save hang loat.',
    badge: 'Nhay cam',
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

  // Reset form khi dong Dialog (cancel hoac thanh cong).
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
      notify.error('Ly do phai co it nhat 5 ky tu (audit trail).')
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
          ? `Da tat ${pending.key} rate-limit.`
          : `Da bat lai ${pending.key} rate-limit.`,
      )
      setPending(null)
    } catch (err) {
      notify.error(err?.message || 'Khong cap nhat duoc rate-limit.')
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Van hanh he thong"
        title="Rate"
        em="Limit"
        description="Tam thoi tat / bat rate-limit cho 3 nhom route. Moi thao tac deu ghi audit log."
      />

      <EditorialCallout
        tone="amber"
        label="Can than"
        message="Tat rate-limit se mo cua cho tan cong brute-force / spam. Chi tat trong thoi gian ngan (incident, debug, deploy). Bat lai ngay khi xong. Auto re-enable neu dat expiry lon hon 1 phut."
      />

      {isLoading ? (
        <EditorialEmpty eyebrow="Tai..." message="Dang lay trang thai rate-limit." />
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
                meta={state.isDisabled ? 'DANG TAT' : 'Dang bat'}
                animationDelay={120}
              >
                <p className="text-[14px] text-slate-600">{lim.description}</p>

                {state.isDisabled && (
                  <div className="mt-4 rounded-md border border-rose-300 bg-rose-50 p-3 text-[13px] text-rose-900">
                    <div className="font-medium">Dang duoc tat boi admin.</div>
                    {state.disabledReason && (
                      <div className="mt-1">
                        Ly do: <strong>{state.disabledReason}</strong>
                      </div>
                    )}
                    {state.disabledBy && (
                      <div className="mt-1">Nguoi tat: {state.disabledBy}</div>
                    )}
                    {state.expiresAt && (
                      <div className="mt-1">
                        Tu bat lai luc: {formatExpiresAt(state.expiresAt)}
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between gap-4">
                  <Label
                    htmlFor={`switch-${lim.key}`}
                    className="text-[14px] font-medium"
                  >
                    {state.isDisabled ? 'Bat lai' : 'Tam tat'} rate-limit '{lim.key}'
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
              {pending?.nextEnabled ? 'Tat' : 'Bat lai'} rate-limit?
            </DialogTitle>
            <DialogDescription>
              {pending && (
                <>
                  Ban dang <strong>{pending.nextEnabled ? 'TAT' : 'BAT LAI'}</strong>{' '}
                  limiter <strong>{pending.key}</strong>. Hanh dong nay se:
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px]">
                    <li>Ghi audit log day du (ly do, thoi gian, IP).</li>
                    <li>Ap dung ngay cho toan bo Node instance (qua Redis cache).</li>
                    <li>
                      {pending.nextEnabled
                        ? 'Mo cua cho spam/brute-force trong khoang thoi gian tat.'
                        : 'Khoi phuc trang thai binh thuong.'}
                    </li>
                  </ul>
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="reason">Ly do * (audit trail)</Label>
              <Input
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="vd: Incident deploy Q4, can tat trong 5 phut"
                maxLength={500}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="expiry">Tu bat lai luc (optional, it nhat 1 phut)</Label>
              <Input
                id="expiry"
                type="datetime-local"
                value={expiresAtLocal}
                onChange={(e) => setExpiresAtLocal(e.target.value)}
              />
              <p className="text-[12px] text-slate-500">
                De trong = tu bat lai bang tay qua UI.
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
              Huy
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
              {pending?.nextEnabled ? 'Xac nhan tat' : 'Xac nhan bat lai'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
