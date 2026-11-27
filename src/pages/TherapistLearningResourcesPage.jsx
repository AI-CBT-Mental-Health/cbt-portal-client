import { Link, useSearchParams } from 'react-router-dom'

import { TherapistAssignmentsPage } from './TherapistAssignmentsPage'
import { TherapistQuestionBankPage } from './TherapistQuestionBankPage'

export function TherapistLearningResourcesPage() {
  const [params] = useSearchParams()
  const bank = params.get('tab') === 'bank'
  return (
    <div>
      <nav
        aria-label="Bài tập và câu hỏi"
        className="mx-auto mt-6 flex max-w-5xl gap-2 rounded-2xl bg-slate-100 p-1.5"
      >
        {[
          ['assigned', 'Bài tập đã giao'],
          ['bank', 'Ngân hàng câu hỏi'],
        ].map(([id, title]) => (
          <Link
            key={id}
            to={`/therapist/assignments?tab=${id}`}
            aria-current={(bank ? id === 'bank' : id === 'assigned') ? 'page' : undefined}
            className={`flex-1 rounded-xl px-4 py-3 text-center text-sm font-semibold focus-visible:ring-2 focus-visible:ring-brand-600 ${(bank ? id === 'bank' : id === 'assigned') ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500'}`}
          >
            {title}
          </Link>
        ))}
      </nav>
      {bank ? <TherapistQuestionBankPage /> : <TherapistAssignmentsPage />}
    </div>
  )
}
