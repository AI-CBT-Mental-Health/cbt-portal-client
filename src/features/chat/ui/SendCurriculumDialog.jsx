import { MessageCircle, Send } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Button,
  Alert,
  Label,
  Skeleton,
} from '@/components/ui'
import { clientDisplayName } from '@/core/format/displayIdentity'
import { useChatThreads } from '@/features/chat/data/useChatSocket'
import { useAddSystemEvent } from '@/features/chat/data/useSystemEvents'
import { useMyClients } from '@/features/quiz/data/useQuizzes'
import { useActiveThreadStore } from '@/stores/activeThreadStore'
import { useAuthStore } from '@/stores/authStore'

export function SendCurriculumDialog({ course, onClose }) {
  const [clientId, setClientId] = useState('')
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const { clients = [], isLoading: clientsLoading } = useMyClients({ limit: 500 })
  const { threads = [] } = useChatThreads()
  const setActiveThread = useActiveThreadStore((state) => state.setActiveThread)

  const recipients = useMemo(() => {
    const threadsByClient = new Map(
      threads.filter((thread) => thread.kind === 'care').map((thread) => [thread.clientId, thread]),
    )
    return clients
      .filter((client) => client.assignedCounselorId === user?.id)
      .map((client) => ({ client, thread: threadsByClient.get(client.id) }))
  }, [clients, threads, user?.id])
  const activeRecipient = recipients.find((recipient) => recipient.client.id === clientId)
  const addSystemEvent = useAddSystemEvent(activeRecipient?.thread?.id)

  async function sendToChat() {
    if (!course || !activeRecipient?.thread || sending) return
    setSending(true)
    setError(null)
    try {
      const { apiFetch } = await import('@/core/http/httpClient')
      const enrollment = await apiFetch('/curricula/enroll', {
        method: 'POST',
        body: JSON.stringify({ curriculumId: course.id, clientId, counselorId: user.id }),
      })
      await addSystemEvent.mutateAsync({
        kind: 'curriculum',
        title: course.title,
        linkTarget: `/client/sessions?invitation=${encodeURIComponent(enrollment.id)}`,
      })
      setActiveThread({
        threadId: activeRecipient.thread.id,
        clientId,
        clientAlias: activeRecipient.thread.clientAlias,
      })
      onClose()
      navigate('/therapist/chat')
    } catch (err) {
      setError(err?.message || 'Không gửi được chương trình vào chat.')
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={!!course} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-brand-700" />
            Gửi vào chat
          </DialogTitle>
          <DialogDescription>
            Gửi lời mời tham gia {course?.title} vào chat. Khách hàng cần tự xác nhận tham gia trước
            khi bạn có thể đặt lịch cho chương trình này.
          </DialogDescription>
        </DialogHeader>
        {clientsLoading ? (
          <Skeleton className="h-11 rounded-xl" />
        ) : recipients.length === 0 ? (
          <Alert variant="warning" className="rounded-xl">
            Chưa có khách hàng được phân công và có cuộc trò chuyện để gửi chương trình.
          </Alert>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="send-curriculum-client" className="text-slate-700">
              Khách hàng được phân công
            </Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger id="send-curriculum-client">
                <SelectValue placeholder="Chọn client" />
              </SelectTrigger>
              <SelectContent>
                {recipients.map(({ client }) => (
                  <SelectItem key={client.id} value={client.id}>
                    {clientDisplayName(client)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {error && (
          <Alert variant="error" role="alert" className="rounded-xl">
            {error}
          </Alert>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Huỷ
          </Button>
          <Button
            type="button"
            variant="brand"
            disabled={!activeRecipient?.thread || sending}
            onClick={() => void sendToChat()}
            className="gap-1.5"
          >
            <Send className="h-4 w-4" />
            {sending ? 'Đang gửi…' : 'Gửi vào chat'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
