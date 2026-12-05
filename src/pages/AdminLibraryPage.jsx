import { WorksheetLibrary } from '@/features/handouts/ui/WorksheetLibrary'

export function AdminLibraryPage() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Kho bài tập CBT</h1>
        <p className="text-sm text-slate-600">
          Biểu mẫu tiếng Việt được điều chỉnh từ tài liệu Brief CBT của VA MIRECC: Provider Guide
          2021 và Therapist Guide 2008.
        </p>
      </header>
      <WorksheetLibrary />
    </main>
  )
}
