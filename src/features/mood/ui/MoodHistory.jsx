import { formatFullDate, formatShortDate, moodOf } from '../domain/moods'

/** Danh sách các ngày đã qua, nhóm inset kiểu iOS với đường kẻ hairline. */
export function MoodHistory({ logs }) {
  return (
    <ol
      aria-labelledby="mood-history"
      className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden"
      role="list"
    >
      {logs.map((log) => {
        const mood = moodOf(log.mood)
        return (
          <li key={log.id} className="flex items-start gap-4 px-4 py-4 sm:px-5">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl"
              style={{ backgroundColor: `${mood.light}99` }}
              role="img"
              aria-label={mood.label}
            >
              {mood.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="text-[15px] font-semibold text-slate-900">
                  {formatShortDate(log.loggedOn)}
                </span>
                <span className="text-xs text-slate-500">{formatFullDate(log.loggedOn)}</span>
              </div>
              <div className="text-sm text-slate-600">{mood.label}</div>
              {log.note && (
                <p className="mt-1.5 text-[15px] leading-relaxed text-slate-700">{log.note}</p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
