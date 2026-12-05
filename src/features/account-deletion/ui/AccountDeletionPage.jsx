/**
 * @file AccountDeletionPage — Quyền xóa tài khoản (Điều 11 NĐ 13/2023).
 *
 * Flow 3 bước:
 * 1. Nhập lý do + tích xác nhận → POST /request-deletion → confirmToken hiển thị (dev).
 * 2. User click confirmToken (hoặc paste vào input) → POST /confirm-deletion → status=confirmed, 7-day countdown.
 * 3. Status hiển thị: 'pending' | 'confirmed' (with date) | 'completed' | 'cancelled'.
 *    Nếu 'confirmed': có nút "Hủy yêu cầu" (cancel trong 7 ngày).
 *
 * Production: confirmToken sẽ được gửi qua email và confirm qua link.
 * Dev: confirmToken hiện ngay để test nhanh.
 */
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label, Textarea } from '@/components/ui/input'
import { notify } from '@/components/ui/notify'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  getDeletionStatus,
  requestDeletion,
  confirmDeletion,
  cancelDeletion,
} from '@/features/account-deletion/data/accountApi'
import { useAuthStore } from '@/stores/authStore'

const REASONS = [
  { value: 'no_longer_needed', label: 'Không còn cần tư vấn' },
  { value: 'switching_service', label: 'Đổi sang dịch vụ khác' },
  { value: 'privacy_concern', label: 'Lo ngại về quyền riêng tư' },
  { value: 'other', label: 'Lý do khác' },
]

export function AccountDeletionPage() {
  const user = useAuthStore((s) => s.user)
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [confirmError, setConfirmError] = useState(null)
  const [reason, setReason] = useState('no_longer_needed')
  const [customReason, setCustomReason] = useState('')
  const [confirmChecked, setConfirmChecked] = useState(false)
  const [pendingToken, setPendingToken] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!user) return
    void load()
  }, [user])

  async function load() {
    setLoading(true)
    try {
      const s = await getDeletionStatus()
      setStatus(s)
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Lỗi tải trạng thái')
    } finally {
      setLoading(false)
    }
  }

  async function handleRequest() {
    if (!confirmChecked) {
      setConfirmError('Vui lòng tích xác nhận')
      return
    }
    setConfirmError(null)
    setSubmitting(true)
    try {
      const result = await requestDeletion(reason === 'other' ? customReason : reason)
      setPendingToken(result.confirmToken)
      await load()
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Lỗi gửi yêu cầu')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirm() {
    if (!pendingToken) return
    setSubmitting(true)
    try {
      await confirmDeletion(pendingToken)
      setPendingToken(null)
      await load()
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Lỗi xác nhận')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCancel() {
    setSubmitting(true)
    try {
      await cancelDeletion()
      setPendingToken(null)
      await load()
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Lỗi hủy')
    } finally {
      setSubmitting(false)
    }
  }

  if (!user) return <div className="p-8 text-sm text-gray-500">Vui lòng đăng nhập.</div>
  if (loading) return <div className="p-8 text-sm text-gray-500">Đang tải...</div>

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold text-gray-900">Xóa tài khoản</h1>
      <p className="mt-1 text-sm text-gray-500">
        Theo Điều 11 Nghị định 13/2023/NĐ-CP, bạn có quyền yêu cầu xóa tài khoản và dữ liệu cá nhân.
      </p>

      {/* Status banner */}
      {status && status.status !== 'none' && (
        <div
          className={`mt-6 rounded-lg border p-4 ${
            status.status === 'confirmed'
              ? 'border-amber-200 bg-amber-50'
              : status.status === 'completed'
                ? 'border-gray-200 bg-gray-50'
                : status.status === 'cancelled'
                  ? 'border-blue-200 bg-blue-50'
                  : 'border-blue-200 bg-blue-50'
          }`}
        >
          <h2 className="font-medium text-gray-900">
            {status.status === 'pending' && 'Yêu cầu đang chờ xác nhận'}
            {status.status === 'confirmed' && 'Yêu cầu đã xác nhận — chờ 7 ngày cooling-off'}
            {status.status === 'completed' && 'Tài khoản đã được xóa'}
            {status.status === 'cancelled' && 'Yêu cầu đã hủy'}
          </h2>
          {status.scheduledDeletionAt && (
            <p className="mt-1 text-sm text-gray-700">
              Thời điểm xóa:{' '}
              <strong>{new Date(status.scheduledDeletionAt).toLocaleString('vi-VN')}</strong>
            </p>
          )}
          {status.status === 'confirmed' && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancel}
              disabled={submitting}
              className="mt-3"
            >
              Hủy yêu cầu xóa
            </Button>
          )}
        </div>
      )}

      {/* Bước 1: form yêu cầu */}
      {(!status || status.status === 'none' || status.status === 'cancelled') && !pendingToken && (
        <section className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="text-lg font-medium text-gray-900">Yêu cầu xóa tài khoản</h2>
          <p className="mt-1 text-sm text-gray-500">
            Bạn sẽ có 7 ngày để hủy. Sau 7 ngày, thông tin cá nhân (tên, email, số điện thoại) sẽ
            được ẩn danh hóa. Audit log và dữ liệu y tế vẫn được lưu theo quy định (7-10 năm).
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="deletion-reason" className="block text-sm font-medium text-gray-700">
                Lý do
              </label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger id="deletion-reason" className="mt-1 w-full">
                  <SelectValue placeholder="Chọn lý do" />
                </SelectTrigger>
                <SelectContent>
                  {REASONS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {reason === 'other' && (
              <div>
                <Label
                  htmlFor="deletion-custom-reason"
                  className="block text-sm font-medium text-gray-700"
                >
                  Lý do cụ thể
                </Label>
                <Textarea
                  id="deletion-custom-reason"
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  className="mt-1"
                />
              </div>
            )}

            <label htmlFor="deletion-confirm" className="flex items-start gap-2">
              <Checkbox
                id="deletion-confirm"
                checked={confirmChecked}
                onCheckedChange={(v) => {
                  setConfirmChecked(v === true)
                  if (v === true) setConfirmError(null)
                }}
                className="mt-1"
                aria-invalid={confirmError ? 'true' : undefined}
                aria-describedby={confirmError ? 'deletion-confirm-error' : undefined}
              />
              <span className="text-sm text-gray-700">
                Tôi hiểu rằng dữ liệu y tế (audit log, lịch sử session) vẫn sẽ được lưu theo quy
                định, và tài khoản sẽ bị khóa sau 7 ngày nếu không hủy.
              </span>
            </label>
            {confirmError && (
              <p id="deletion-confirm-error" role="alert" className="text-sm text-red-700">
                {confirmError}
              </p>
            )}

            <Button
              variant="destructive"
              onClick={handleRequest}
              disabled={submitting}
            >
              {submitting ? 'Đang gửi...' : 'Gửi yêu cầu xóa'}
            </Button>
          </div>
        </section>
      )}

      {/* Bước 2: xác nhận token */}
      {pendingToken && (
        <section className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h2 className="text-lg font-medium text-gray-900">Xác nhận yêu cầu</h2>
          <p className="mt-1 text-sm text-gray-700">
            Trong production, chúng tôi sẽ gửi link xác nhận qua email. Trong dev, sử dụng token bên
            dưới:
          </p>
          <code className="mt-2 block break-all rounded bg-white p-2 font-mono text-xs text-gray-900">
            {pendingToken}
          </code>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={submitting}
            className="mt-3"
          >
            {submitting ? 'Đang xác nhận...' : 'Xác nhận xóa tài khoản'}
          </Button>
        </section>
      )}
    </div>
  )
}
