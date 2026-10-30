import { MOODS } from '../domain/moods'

/**
 * Quỹ đạo 7 ngày: mỗi cột là một ngày, chấm nằm cao/thấp theo mức tâm trạng
 * (giống biểu đồ State of Mind). Ngày chưa ghi là vòng nét đứt ở giữa để
 * "trống" đọc ra là chưa có dữ liệu, không phải mức trung bình.
 *
 * @param {{ days: ReturnType<typeof import('../domain/moods').recentDays> }} props
 */
export function WeekTrend({ days }) {
  return (
    <ol className="grid grid-cols-7 gap-1" aria-label="Tâm trạng 7 ngày gần nhất">
      {days.map((day) => {
        const mood = day.value === null ? null : MOODS[day.value - 1]
        const bottom = mood ? ((mood.value - 1) / (MOODS.length - 1)) * 100 : 50
        return (
          <li
            key={day.iso}
            aria-label={`${day.weekdayLong} ${day.dayMonth}: ${mood ? mood.label : 'chưa ghi'}`}
            className="flex flex-col items-center gap-2"
          >
            <div className="relative h-28 w-full" aria-hidden="true">
              <span className="absolute inset-y-1 left-1/2 w-px -translate-x-1/2 bg-slate-900/[0.06]" />
              {mood ? (
                <span
                  className="ed-scale-in absolute left-1/2 h-4 w-4 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-white"
                  style={{ bottom: `calc(${bottom}% * 0.86 + 7%)`, backgroundColor: mood.deep }}
                />
              ) : (
                <span className="absolute bottom-1/2 left-1/2 h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full border border-dashed border-slate-400" />
              )}
            </div>
            <span
              aria-hidden="true"
              className={`text-xs ${
                day.isToday ? 'font-semibold text-slate-900' : 'font-medium text-slate-500'
              }`}
            >
              {day.weekday}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
