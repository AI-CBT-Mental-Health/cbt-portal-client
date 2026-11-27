import { apiBaseUrl } from '@/core/config/env'

export function SessionHistory({ calls = [], recordings = [], sessionId }) {
  return (
    <section className="space-y-4 border-t border-slate-200 p-5" aria-label="Lịch sử cuộc gọi">
      <h3 className="font-semibold">Cuộc gọi và bản ghi âm</h3>
      {!calls.length && <p className="text-sm text-slate-500">Chưa có lịch sử cuộc gọi.</p>}
      {calls.map((call) => (
        <div key={call.id} className="rounded-xl bg-slate-50 p-4 text-sm">
          <p>Bắt đầu: {new Date(call.startedAt).toLocaleString('vi-VN')}</p>
          <p className="mt-1 text-slate-500">
            {call.endedAt
              ? `Kết thúc: ${new Date(call.endedAt).toLocaleString('vi-VN')} · ${Math.max(0, Math.round((Date.parse(call.endedAt) - Date.parse(call.startedAt)) / 1000))} giây`
              : 'Chưa có thời điểm kết thúc'}
          </p>
          {!recordings.some((r) => r.callId === call.id) && (
            <p className="mt-2 text-slate-500">Cuộc gọi này chưa có bản ghi âm.</p>
          )}
        </div>
      ))}
      {recordings.map((r) => (
        <div key={r.id}>
          <p className="mb-2 text-xs text-slate-500">
            {new Date(r.createdAt).toLocaleString('vi-VN')} · {r.durationSeconds} giây
          </p>
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio
            controls
            preload="none"
            className="w-full"
            crossOrigin="use-credentials"
            src={`${apiBaseUrl}/sessions/${encodeURIComponent(sessionId)}/recordings/${encodeURIComponent(r.id)}`}
          />
        </div>
      ))}
      {!recordings.length && (
        <p className="text-sm text-slate-500">
          Chưa có bản ghi âm. Lịch sử cuộc gọi và bản ghi được lưu riêng.
        </p>
      )}
    </section>
  )
}
