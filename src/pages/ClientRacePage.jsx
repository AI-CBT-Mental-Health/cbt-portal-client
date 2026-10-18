/**
 * ClientRacePage — trang race (Q1 D+) cho client.
 *
 * Route: /client/race
 * Route: /client/race/:raceGroupId
 *
 * Flow:
 *  1. /client/race (khong co raceGroupId):
 *     - Hien thi top-3 counselors tu /counselors/match/ranked?limit=3
 *     - Button "Gui yeu cau toi ca 3" -> POST /connection-requests/race
 *     - Navigate toi /client/race/:raceGroupId
 *
 *  2. /client/race/:raceGroupId:
 *     - Hien thi race status (3 requests, 1 winner neu co)
 *     - Countdown thoi gian con lai (2h)
 *     - Polling 5s de cap nhat
 */
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { useRequestRace, useRaceStatus, useRaceCountdown } from '@/features/connection-requests/data/useRace'
import { useRankedCounselors } from '@/features/counselors/data/useCounselors'

export function ClientRaceListPage() {
  const navigate = useNavigate()
  const { data, isLoading, error } = useRankedCounselors({ limit: 3 })
  const requestRace = useRequestRace()
  const [selected, setSelected] = useState(/** @type {Set<string>} */ (new Set()))

  const top3 = data?.counselors?.slice(0, 3) || []

  const toggleCounselor = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else if (next.size < 3) {
        next.add(id)
      }
      return next
    })
  }

  const handleStartRace = async () => {
    if (selected.size !== 3) {
      alert('Vui lòng chọn đúng 3 counselors')
      return
    }
    try {
      const result = await requestRace.mutateAsync({
        top3CounselorIds: Array.from(selected),
      })
      navigate(`/client/race/${result.raceGroupId}`)
    } catch (err) {
      alert(`Lỗi: ${err.message}`)
    }
  }

  if (isLoading) {
    return <div className="p-8 text-center text-sm text-gray-500">Đang tải...</div>
  }
  if (error) {
    return <div className="p-8 text-center text-sm text-red-500">Lỗi: {error.message}</div>
  }
  if (top3.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-gray-500">
        Không có counselor nào để race. Vui lòng quay lại{' '}
        <Link to="/client/counselors" className="text-blue-500 underline">
          danh sách counselor
        </Link>
        .
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Cần counselor gấp</h1>
        <p className="mt-1 text-sm text-gray-600">
          Chọn 3 counselors — chúng tôi sẽ gửi yêu cầu tới cả 3. Counselor nào phản hồi nhanh nhất sẽ nhận bạn.
        </p>
      </div>

      <div className="space-y-3">
        {top3.map((c, idx) => (
          <label
            key={c.id}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${
              selected.has(c.id) ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
            }`}
          >
            <input
              type="checkbox"
              checked={selected.has(c.id)}
              onChange={() => toggleCounselor(c.id)}
              aria-label={`Chọn tham vấn viên ${c.fullName}`}
              className="mt-1"
            />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">
                  Top-{idx + 1}: {c.fullName}
                </h3>
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">
                  {c.matchScore} điểm
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500">{c.reasons?.join(' • ')}</p>
            </div>
          </label>
        ))}
      </div>

      <button
        onClick={handleStartRace}
        disabled={selected.size !== 3 || requestRace.isPending}
        className="w-full rounded bg-blue-500 px-4 py-3 text-base font-medium text-white hover:bg-blue-600 disabled:bg-gray-300"
        data-testid="start-race-button"
      >
        {requestRace.isPending ? 'Đang gửi...' : `Gửi yêu cầu tới ${selected.size || 0}/3 counselor`}
      </button>
    </div>
  )
}

export function ClientRaceDetailPage() {
  const { raceGroupId } = useParams()
  const { data, isLoading, error } = useRaceStatus(raceGroupId)
  const { formatted, expired } = useRaceCountdown(data?.expiresAt)

  if (isLoading) {
    return <div className="p-8 text-center text-sm text-gray-500">Đang tải...</div>
  }
  if (error) {
    return <div className="p-8 text-center text-sm text-red-500">Lỗi: {error.message}</div>
  }

  const requests = data?.requests || []
  const winner = requests.find((r) => r.status === 'accepted')
  const losers = requests.filter((r) => r.status === 'cancelled')
  const stillPending = requests.filter((r) => r.status === 'pending')

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Race #{raceGroupId.slice(0, 8)}</h1>
        {winner ? (
          <p className="mt-1 text-sm text-emerald-600">
            ✅ Đã kết nối với counselor!
          </p>
        ) : expired ? (
          <p className="mt-1 text-sm text-amber-600">
            ⏰ Race đã timeout — đang chờ supervisor hỗ trợ
          </p>
        ) : (
          <p className="mt-1 text-sm text-gray-600">
            Đang chờ {stillPending.length}/3 counselor phản hồi (còn {formatted})
          </p>
        )}
      </div>

      <div className="space-y-2">
        {requests.map((r) => (
          <div
            key={r.id}
            className={`flex items-center justify-between rounded border p-3 ${
              r.status === 'accepted'
                ? 'border-emerald-500 bg-emerald-50'
                : r.status === 'cancelled'
                ? 'border-gray-200 bg-gray-50 opacity-60'
                : 'border-blue-300 bg-blue-50'
            }`}
          >
            <div>
              <div className="text-sm font-medium">Top-{r.racePosition}</div>
              <div className="text-xs text-gray-500">Counselor: {r.counselorId}</div>
            </div>
            <div className="text-xs">
              {r.status === 'pending' && '⏳ Đang chờ'}
              {r.status === 'accepted' && '✅ Đã nhận'}
              {r.status === 'cancelled' && '❌ Đã hủy'}
            </div>
          </div>
        ))}
      </div>

      {winner && (
        <Link
          to={`/client/chat/${data.clientId}-${winner.counselorId}`}
          className="block w-full rounded bg-emerald-500 px-4 py-3 text-center text-base font-medium text-white hover:bg-emerald-600"
          data-testid="open-chat-button"
        >
          Mở chat với counselor
        </Link>
      )}
    </div>
  )
}
