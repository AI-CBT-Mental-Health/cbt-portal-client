import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'
import { SubmissionInbox } from '@/features/treatment/ui/SubmissionInbox'

export function TherapistAssignmentsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 py-6 sm:py-8">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-semibold">Bài tập và phản hồi</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Xem tệp bài làm, chấm theo tiêu chí và gửi phản hồi. Để giao bài, mở chương trình của
            thân chủ và chọn buổi tương ứng.
          </p>
        </div>
        <Button asChild variant="brand">
          <Link to="/therapist/clients">Chọn thân chủ để giao bài</Link>
        </Button>
      </header>
      <SubmissionInbox />
    </div>
  )
}
