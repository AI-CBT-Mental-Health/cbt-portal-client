import { useState } from 'react'
import { EditorialHero, EditorialTabBar } from '@/components/ui'
import { SoapDraftPanel } from '@/features/ai/ui/SoapDraftPanel'
import { SubmissionInbox } from '@/features/treatment/ui/SubmissionInbox'

const PAGE_TABS = [
  { id: 'submissions', label: 'Bài nộp' },
  { id: 'soap', label: 'Ghi chú SOAP' },
]
export function TherapistNotesPage() {
  const [tab, setTab] = useState('submissions')
  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        title="Ghi chú &"
        em="phản hồi"
        description="Xem bài nộp của thân chủ, gửi phản hồi và chuẩn bị ghi chú lâm sàng."
      />
      <EditorialTabBar tabs={PAGE_TABS} active={tab} onChange={setTab} />
      {tab === 'submissions' ? <SubmissionInbox /> : <SoapDraftPanel />}
    </div>
  )
}
