/**
 * @file AccountDeletionPage — Right-to-delete UI (Điều 11 ND 13/2023).
 *
 * Flow 3 step:
 * 1. Nhap ly do + confirm checkbox → POST /request-deletion → confirmToken hien thi (dev).
 * 2. User click confirmToken (hoac paste vao input) → POST /confirm-deletion → status=confirmed, 7-day countdown.
 * 3. Status hien thi: 'pending' | 'confirmed' (with date) | 'completed' | 'cancelled'.
 *    Neu 'confirmed': co nut "Huy yeu cau" (cancel trong 7 ngay).
 *
 * Production: confirmToken se duoc gui qua email va confirm qua link.
 * Dev: confirmToken hien ngay de test nhanh.
 */
import { useEffect, useState } from 'react'
import { useAuthStore } from '@/stores/authStore'
import {
  getDeletionStatus,
  requestDeletion,
  confirmDeletion,
  cancelDeletion,
} from '@/features/account-deletion/data/accountApi'

const REASONS = [
  { value: 'no_longer_needed', label: 'Khong con can tu van' },
  { value: 'switching_service', label: 'Doi sang dich vu khac' },
  { value: 'privacy_concern', label: 'Lo ngai ve quyen rieng tu' },
  { value: 'other', label: 'Ly do khac' },
]

export function AccountDeletionPage() {
  const user = useAuthStore((s) => s.user)
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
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
    setError(null)
    try {
      const s = await getDeletionStatus()
      setStatus(s)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Loi tai trang thai')
    } finally {
      setLoading(false)
    }
  }

  async function handleRequest() {
    if (!confirmChecked) {
      setError('Vui long tich xac nhan')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const result = await requestDeletion(reason === 'other' ? customReason : reason)
      setPendingToken(result.confirmToken)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Loi gui yeu cau')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirm() {
    if (!pendingToken) return
    setSubmitting(true)
    setError(null)
    try {
      await confirmDeletion(pendingToken)
      setPendingToken(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Loi confirm')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCancel() {
    setSubmitting(true)
    setError(null)
    try {
      await cancelDeletion()
      setPendingToken(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Loi huy')
    } finally {
      setSubmitting(false)
    }
  }

  if (!user) return <div className="p-8 text-sm text-gray-500">Vui long dang nhap.</div>
  if (loading) return <div className="p-8 text-sm text-gray-500">Dang tai...</div>

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold text-gray-900">Xoa tai khoan</h1>
      <p className="mt-1 text-sm text-gray-500">
        Theo Điều 11 Nghị định 13/2023/NĐ-CP, ban co quyen yeu cau xoa tai khoan va du lieu ca nhan.
      </p>

      {error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Status banner */}
      {status && status.status !== 'none' && (
        <div className={`mt-6 rounded-lg border p-4 ${
          status.status === 'confirmed'
            ? 'border-amber-200 bg-amber-50'
            : status.status === 'completed'
              ? 'border-gray-200 bg-gray-50'
              : status.status === 'cancelled'
                ? 'border-blue-200 bg-blue-50'
                : 'border-blue-200 bg-blue-50'
        }`}>
          <h2 className="font-medium text-gray-900">
            {status.status === 'pending' && 'Yeu cau dang cho xac nhan'}
            {status.status === 'confirmed' && 'Yeu cau da xac nhan — cho 7 ngay cooling-off'}
            {status.status === 'completed' && 'Tai khoan da duoc xoa'}
            {status.status === 'cancelled' && 'Yeu cau da huy'}
          </h2>
          {status.scheduledDeletionAt && (
            <p className="mt-1 text-sm text-gray-700">
              Thoi diem xoa: <strong>{new Date(status.scheduledDeletionAt).toLocaleString('vi-VN')}</strong>
            </p>
          )}
          {status.status === 'confirmed' && (
            <button
              type="button"
              onClick={handleCancel}
              disabled={submitting}
              className="mt-3 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Huy yeu cau xoa
            </button>
          )}
        </div>
      )}

      {/* Step 1: form yeu cau */}
      {(!status || status.status === 'none' || status.status === 'cancelled') && !pendingToken && (
        <section className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="text-lg font-medium text-gray-900">Yeu cau xoa tai khoan</h2>
          <p className="mt-1 text-sm text-gray-500">
            Ban se co 7 ngay de huy. Sau 7 ngay, thong tin ca nhan (ten, email, so dien thoai) se duoc an danh hoa.
            Audit log va du lieu y te van duoc luu theo quy dinh (7-10 nam).
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">Ly do</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                {REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {reason === 'other' && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Ly do cu the</label>
                <textarea
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={confirmChecked}
                onChange={(e) => setConfirmChecked(e.target.checked)}
                className="mt-1"
              />
              <span className="text-sm text-gray-700">
                Toi hieu rang du lieu y te (audit log, lich su session) van se duoc luu theo quy dinh, va tai khoan se bi khoa sau 7 ngay neu khong huy.
              </span>
            </label>

            <button
              type="button"
              onClick={handleRequest}
              disabled={!confirmChecked || submitting}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {submitting ? 'Dang gui...' : 'Gui yeu cau xoa'}
            </button>
          </div>
        </section>
      )}

      {/* Step 2: confirm token */}
      {pendingToken && (
        <section className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h2 className="text-lg font-medium text-gray-900">Xac nhan yeu cau</h2>
          <p className="mt-1 text-sm text-gray-700">
            Trong production, chung toi se gui link xac nhan qua email. Trong dev, su dung token ben duoi:
          </p>
          <code className="mt-2 block break-all rounded bg-white p-2 font-mono text-xs text-gray-900">
            {pendingToken}
          </code>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="mt-3 rounded-md bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            {submitting ? 'Dang xac nhan...' : 'Xac nhan xoa tai khoan'}
          </button>
        </section>
      )}
    </div>
  )
}
