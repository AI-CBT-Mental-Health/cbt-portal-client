/**
 * AssignCounselorModal — drawer xác nhận gán/reassign counselor cho 1 bệnh
 * nhân (Phase 5A).
 *
 * Modes:
 *  - 'claim'     : therapist tự gán mình cho client unassigned.
 *  - 'reassign'  : supervisor/admin gán counselor khác (kèm dropdown chọn).
 *  - 'unassign'  : supervisor gỡ counselor hiện tại (gửi counselorId=null).
 *
 * Side-effects được cảnh báo rõ trong UI:
 *  - Cancel tất cả `connection_requests` pending của client.
 *  - Audit log (claim/reassign/unassign) tự động ghi ở BE.
 *
 * @file features/clients/ui/AssignCounselorModal.jsx
 */

import { AlertTriangle, CheckCircle2, Loader2, UserCheck, UserMinus, UserPlus } from 'lucide-react'
import { useState } from 'react'

import {
  Button,
  Drawer,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { clientDisplayName } from '@/core/format/displayIdentity'
import { useClaimClient, useReassignClient } from '@/features/clients/data/useClaimClient'

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {object} props.client — shape từ BE: { id, fullName, ... }
 * @param {'claim'|'reassign'|'unassign'} props.mode
 * @param {Array<{id: string, fullName: string}>} [props.availableCounselors]
 *   Danh sách counselor để chọn khi mode='reassign'. Bắt buộc khi mode='reassign'.
 * @param {object} [props.currentCounselor] — { id, fullName } khi mode='reassign'
 */
export function AssignCounselorModal({
  open,
  onClose,
  client,
  mode,
  availableCounselors = [],
  currentCounselor = null,
}) {
  if (!client) return null

  const titleByMode = {
    claim: 'Gán tham vấn viên',
    reassign: 'Chuyển counselor',
    unassign: 'Gỡ counselor',
  }
  // Biệt danh do bệnh nhân đặt thay cho tên pháp lý khi có.
  const displayName = clientDisplayName(client)
  const descByMode = {
    claim: `Gán tham vấn viên phụ trách cho ${displayName}.`,
    reassign: `Chọn counselor mới cho ${displayName}.`,
    unassign: `Gỡ counselor hiện tại khỏi ${displayName}.`,
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={titleByMode[mode] || 'Gán counselor'}
      description={descByMode[mode]}
      width="max-w-md"
    >
      <AssignForm
        key={`${client.id}-${mode}-${open ? 'on' : 'off'}`}
        client={client}
        mode={mode}
        availableCounselors={availableCounselors}
        currentCounselor={currentCounselor}
        onClose={onClose}
      />
    </Drawer>
  )
}

function AssignForm({ client, mode, availableCounselors, currentCounselor, onClose }) {
  const [selectedCounselorId, setSelectedCounselorId] = useState(
    // Default select counselor đầu tiên KHÁC counselor hiện tại.
    availableCounselors.find((c) => c.id !== currentCounselor?.id)?.id ?? '',
  )
  const [errorMsg, setErrorMsg] = useState('')
  const [success, setSuccess] = useState(false)

  const claimMutation = useClaimClient()
  const reassignMutation = useReassignClient()

  const isPending = claimMutation.isPending || reassignMutation.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    try {
      if (mode === 'claim') {
        await claimMutation.mutateAsync({ clientId: client.id })
      } else if (mode === 'reassign') {
        if (!selectedCounselorId) {
          setErrorMsg('Vui lòng chọn counselor mới.')
          return
        }
        await reassignMutation.mutateAsync({
          clientId: client.id,
          counselorId: selectedCounselorId,
        })
      } else if (mode === 'unassign') {
        await reassignMutation.mutateAsync({
          clientId: client.id,
          counselorId: null,
        })
      }
      setSuccess(true)
    } catch (err) {
      setErrorMsg(err?.message || 'Thao tác thất bại, vui lòng thử lại.')
    }
  }

  const handleClose = () => {
    if (isPending) return
    onClose?.()
  }

  if (success) {
    return <SuccessPanel mode={mode} clientName={clientDisplayName(client)} onClose={handleClose} />
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3">
        <div className="cbt-avatar-ring h-12 w-12 shrink-0">
          <div className="flex h-full w-full items-center justify-center rounded-full bg-eduwell text-base font-bold text-white">
            {clientDisplayName(client)?.charAt(0)}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{clientDisplayName(client)}</div>
          {client.anonCode && (
            <div className="text-[11px] text-[var(--color-muted)]">
              Mã ẩn danh: {client.anonCode}
            </div>
          )}
        </div>
      </div>

      {currentCounselor && mode !== 'unassign' && (
        <div className="text-xs text-[var(--color-muted)]">
          Counselor hiện tại: <strong>{currentCounselor.fullName || currentCounselor.id}</strong>
        </div>
      )}

      {mode === 'reassign' && (
        <div className="space-y-1.5">
          <Label htmlFor="reassign-counselor">Chọn counselor mới</Label>
          <Select
            value={selectedCounselorId}
            onValueChange={setSelectedCounselorId}
            disabled={isPending}
          >
            <SelectTrigger id="reassign-counselor" className="h-9 text-[13px]">
              <SelectValue placeholder="Chọn counselor" />
            </SelectTrigger>
            <SelectContent>
              {availableCounselors
                .filter((c) => c.id !== currentCounselor?.id)
                .map((c) => (
                  <SelectItem key={c.id} value={c.id} className="py-2.5">
                    <span className="block font-medium">{c.fullName}</span>
                    <span className="block whitespace-normal text-xs text-slate-500">
                      {c.specialty?.length ? c.specialty.join(', ') : 'Chưa cập nhật chuyên môn'}
                      {Number.isFinite(c.experience) ? ` · ${c.experience} năm kinh nghiệm` : ''}
                    </span>
                    {c.bio && (
                      <span className="block whitespace-normal text-xs text-slate-500">
                        {c.bio}
                      </span>
                    )}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        <div className="flex items-start gap-1.5">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <div>
            Mọi <strong>yêu cầu kết nối đang chờ</strong> của bệnh nhân này sẽ bị huỷ tự động. Hành
            động này được ghi vào audit log.
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
        >
          {errorMsg}
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={handleClose} disabled={isPending}>
          Huỷ bỏ
        </Button>
        <Button
          type="submit"
          variant={mode === 'unassign' ? 'outline' : 'brand'}
          disabled={isPending}
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Đang xử lý...
            </>
          ) : (
            <>
              {mode === 'claim' && <UserPlus className="h-4 w-4" />}
              {mode === 'reassign' && <UserCheck className="h-4 w-4" />}
              {mode === 'unassign' && <UserMinus className="h-4 w-4" />}
              {mode === 'claim' && 'Xác nhận gán'}
              {mode === 'reassign' && 'Xác nhận chuyển'}
              {mode === 'unassign' && 'Xác nhận gỡ'}
            </>
          )}
        </Button>
      </div>
    </form>
  )
}

function SuccessPanel({ mode, clientName, onClose }) {
  const text = {
    claim: `Đã gán ${clientName} cho tham vấn viên phụ trách. Các yêu cầu kết nối đang chờ đã được huỷ.`,
    reassign: `Đã chuyển ${clientName} sang counselor mới.`,
    unassign: `Đã gỡ counselor khỏi ${clientName}. Client sẽ xuất hiện trong pool "Bệnh nhân chờ".`,
  }
  return (
    <div className="space-y-5 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <CheckCircle2 className="h-9 w-9" />
      </div>
      <p className="text-sm text-[var(--color-muted)]">{text[mode]}</p>
      <Button variant="brand" onClick={onClose} className="w-full">
        Đóng
      </Button>
    </div>
  )
}
