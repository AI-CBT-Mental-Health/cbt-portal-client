import { BookOpen, Clock, Layers, CheckCircle2 } from 'lucide-react'
import { useId, useState } from 'react'

import { fromCurriculumApi } from '../data/useMyCurricula'

const TABS = ['Giới thiệu', 'Kết quả', 'Mô-đun', 'Khuyến nghị', 'Lời chứng thực']

export function CourseIntroduction({ curriculum: rawCurriculum, sessions = [], onSelect }) {
  const curriculum = fromCurriculumApi(rawCurriculum)
  const [tab, setTab] = useState('Giới thiệu')
  const id = useId()
  const outcomes = Array.isArray(curriculum.outcomes) ? curriculum.outcomes : []
  const totalMinutes = sessions.reduce(
    (sum, session) => sum + (session.durationMin || curriculum.sessionDurationMin || 0),
    0,
  )
  return (
    <section aria-label="Giới thiệu chương trình" className="space-y-5">
      <div className="grid divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <BookOpen size={19} className="mb-2 text-brand-700" />
          <strong>{sessions.length} buổi điều trị</strong>
          <p className="mt-1 text-sm text-slate-500">Lộ trình theo từng mô-đun</p>
        </div>
        <div className="p-5">
          <Layers size={19} className="mb-2 text-brand-700" />
          <strong>{curriculum.level || 'Chưa xác định cấp độ'}</strong>
          <p className="mt-1 text-sm text-slate-500">Mức độ nội dung chương trình</p>
        </div>
        <div className="p-5">
          <Clock size={19} className="mb-2 text-brand-700" />
          <strong>
            {curriculum.durationLabel ||
              (totalMinutes ? `${totalMinutes} phút nội dung` : 'Chưa có thời lượng')}
          </strong>
          <p className="mt-1 text-sm text-slate-500">
            Ôn tập theo nhịp độ của bạn; buổi gặp theo lịch hẹn
          </p>
        </div>
      </div>
      <div
        className="flex gap-1 overflow-x-auto border-b border-slate-200"
        aria-label="Thông tin chương trình"
      >
        {TABS.map((label, index) => (
          <button
            key={label}
            type="button"
            id={`${id}-tab-${index}`}
            aria-pressed={tab === label}
            aria-controls={`${id}-panel`}
            onClick={() => setTab(label)}
            className={`min-h-11 shrink-0 border-b-2 px-3 text-sm font-medium ${tab === label ? 'border-brand-700 text-brand-700' : 'border-transparent text-slate-600'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        id={`${id}-panel`}
        className="min-h-28 text-sm leading-relaxed"
        aria-labelledby={`${id}-tab-${TABS.indexOf(tab)}`}
      >
        {tab === 'Giới thiệu' && (
          <>
            <h2 className="mb-3 text-lg font-semibold">Về chương trình này</h2>
            <p className="whitespace-pre-wrap text-slate-600">
              {curriculum.summary || 'Người phụ trách chưa bổ sung phần giới thiệu chương trình.'}
            </p>
          </>
        )}
        {tab === 'Kết quả' && (
          <>
            <h2 className="mb-3 text-lg font-semibold">Kết quả mong đợi</h2>
            {outcomes.length ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {outcomes.map((text, index) => (
                  <li key={index} className="flex gap-2">
                    <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-brand-700" />
                    {text}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500">Người phụ trách chưa bổ sung kết quả mong đợi.</p>
            )}
          </>
        )}
        {tab === 'Mô-đun' && (
          <ul className="divide-y divide-slate-100">
            {sessions.map((session) => (
              <li key={session.number}>
                {onSelect ? (
                  <button
                    type="button"
                    onClick={() => onSelect(session.number)}
                    className="w-full py-3 text-left font-medium text-brand-700"
                  >
                    Buổi {session.number} · {session.title}
                  </button>
                ) : (
                  <p className="py-3 font-medium">
                    Buổi {session.number} · {session.title}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
        {tab === 'Khuyến nghị' && (
          <>
            <h2 className="mb-3 text-lg font-semibold">Chuẩn bị cho lộ trình</h2>
            <p className="text-slate-600">
              Thống nhất mục tiêu và lịch hẹn với người phụ trách. Đọc tài liệu trước buổi gặp, dành
              thời gian thực hành và trao đổi khi cần điều chỉnh nhịp độ.
            </p>
            {curriculum.targetSpecialty?.length > 0 && (
              <p className="mt-3">Chuyên môn mục tiêu: {curriculum.targetSpecialty.join(', ')}.</p>
            )}
          </>
        )}
        {tab === 'Lời chứng thực' && (
          <>
            <h2 className="mb-3 text-lg font-semibold">Cảm nhận về chương trình</h2>
            <p className="text-slate-500">
              Chưa có lời chứng thực được công bố cho chương trình này.
            </p>
          </>
        )}
      </div>
    </section>
  )
}
