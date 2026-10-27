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
} from '@/components/ui'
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
      await apiFetch('/curricula/enroll', {
        method: 'POST',
        body: JSON.stringify({ curriculumId: course.id, clientId, counselorId: user.id }),
      })
      await addSystemEvent.mutateAsync({
        kind: 'curriculum',
        title: course.title,
        linkTarget: '/client/curriculum',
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
            {course?.title} sẽ được thêm vào lộ trình của client và hiển thị thành liên kết trong
            cuộc trò chuyện.
          </DialogDescription>
        </DialogHeader>
        {clientsLoading ? (
          <div className="h-12 animate-pulse bg-slate-50" />
        ) : recipients.length === 0 ? (
          <p className="border-l-2 border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Chưa có client được phân công và có cuộc trò chuyện để gửi chương trình.
          </p>
        ) : (
          <div className="space-y-2">
            <label htmlFor="send-curriculum-client" className="text-sm font-medium text-slate-700">
              Client được phân công
            </label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger id="send-curriculum-client">
                <SelectValue placeholder="Chọn client" />
              </SelectTrigger>
              <SelectContent>
                {recipients.map(({ client }) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.fullName || client.anonCode || 'Client'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="border-l-2 border-rose-400 bg-rose-50 px-3 py-2 text-sm text-rose-700"
          >
            {error}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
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
