/**
 * @file SupervisorChatCard — card "Nói chuyện với giám sát viên trước khi chọn".
 *
 * ## Vì sao cần card này
 *
 * Luồng đúng là: client làm đánh giá → nói chuyện với giám sát viên → chọn
 * bác sĩ → giám sát viên DUYỆT bác sĩ đó. Không có kênh giám sát thì bước
 * duyệt biến thành hình thức, và client không có chỗ để hỏi "ca của tôi
 * nên gặp ai".
 *
 * Card này mở thread giám sát (`POST /chat/threads/supervision`) rồi đưa
 * client vào `/client/chat` — đúng inbox split-view sẵn có, không cần trang
 * chat riêng.
 *
 * ## Điều kiện
 *
 * Client phải hoàn tất đánh giá ban đầu (`client_intakes.completed_at`) thì
 * mới mở được kênh giám sát — BE trả 422 nếu chưa. Lý do: giám sát viên cần
 * hồ sơ để duyệt bác sĩ; trao đổi khi chưa có hồ sơ là vô nghĩa.
 */
import { MessageCircle, ShieldCheck, UserCheck } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui'
import { useCreateSupervisionThread } from '@/features/chat/data/useChatSocket'
import { useActiveThreadStore } from '@/stores/activeThreadStore'

/**
 * @param {Object} props
 * @param {boolean} [props.compact] - Bản nhỏ gọn cho empty state.
 * @param {string}  [props.className] - Class bổ sung cho wrapper.
 */
export function SupervisorChatCard({ compact = false, className = '' }) {
  const navigate = useNavigate()
  const setActiveThread = useActiveThreadStore((s) => s.setActiveThread)
  const createThread = useCreateSupervisionThread()
  const [error, setError] = useState(null)

  const handleOpen = async () => {
    setError(null)
    try {
      const thread = await createThread.mutateAsync()
      if (thread) {
        setActiveThread({
          threadId: thread.id,
          clientId: thread.clientId,
          clientAlias: thread.clientAlias,
        })
      }
      navigate('/client/chat')
    } catch (err) {
      setError(
        err?.response?.data?.message ??
          err?.message ??
          'Không mở được kênh giám sát. Vui lòng thử lại sau.',
      )
    }
  }

  if (compact) {
    return (
      <div className={`border-l-2 border-brand-500 bg-brand-50/50 px-4 py-3 ${className}`}>
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-brand-700">
              Cần tư vấn thêm?
            </div>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
              Trao đổi với giám sát viên trước khi chốt bác sĩ.
            </p>
            {error && (
              <p className="mt-1.5 text-[12px] text-rose-700" role="alert">
                {error}
              </p>
            )}
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={handleOpen}
              disabled={createThread.isPending}
              data-testid="supervisor-chat-card-compact"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {createThread.isPending ? 'Đang mở…' : 'Nhờ giám sát viên tư vấn'}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <section
      className={`border border-slate-200 bg-white px-5 py-5 ${className}`}
      data-testid="supervisor-chat-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-eduwell text-white shadow-glow-brand">
            <UserCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3
              className="text-[19px] font-medium leading-tight text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Nói chuyện với giám sát viên trước khi chọn
            </h3>
            <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-slate-600">
              Giám sát viên sẽ đọc hồ sơ đánh giá của bạn và cùng bạn chọn
              bác sĩ phù hợp — trước khi yêu cầu kết nối được gửi đi.
            </p>
          </div>
        </div>

        <Button
          variant="brand"
          onClick={handleOpen}
          disabled={createThread.isPending}
          data-testid="supervisor-chat-card-open"
        >
          <MessageCircle className="h-4 w-4" />
          {createThread.isPending ? 'Đang mở…' : 'Trao đổi với giám sát viên'}
        </Button>
      </div>

      {error && (
        <p className="mt-3 text-[13px] text-rose-700" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
