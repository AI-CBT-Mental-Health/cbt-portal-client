import { useLearning } from '@/features/curricula/data/useLearning'
import { AssignmentCalendar } from '@/features/curricula/ui/AssignmentCalendar'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'
import { useAuthStore } from '@/stores/authStore'

export function ClientExercisesPage() {
  const user = useAuthStore((state) => state.user)
  const { data, isLoading, error } = useLearning(user?.id)

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 py-6 sm:py-8">
      <ClientPageHeader
        title="Bài tập của tôi"
        description="Theo dõi hạn nộp, tài liệu và trạng thái bài làm của bạn."
      />
      {isLoading ? (
        <p role="status">Đang tải bài tập…</p>
      ) : error ? (
        <p role="alert">{error.message}</p>
      ) : (
        <AssignmentCalendar assignments={data?.assignments || []} />
      )}
    </div>
  )
}
