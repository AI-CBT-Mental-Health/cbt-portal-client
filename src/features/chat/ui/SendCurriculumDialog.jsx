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
  Input,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { clientDisplayName } from '@/core/format/displayIdentity'
import { useChatThreads } from '@/features/chat/data/useChatSocket'
import { useAddSystemEvent } from '@/features/chat/data/useSystemEvents'
import { useMyClients } from '@/features/clients/data/useMyClients'
import { useActiveThreadStore } from '@/stores/activeThreadStore'
import { useAuthStore } from '@/stores/authStore'

export function SendCurriculumDialog({ course, onClose, targetClientId }) {
  const [clientId, setClientId] = useState(targetClientId || '')
  const [search, setSearch] = useState('')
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
      .filter(
        (client) =>
          client.assignedCounselorId === user?.id &&
          (!targetClientId || client.id === targetClientId),
      )
      .map((client) => ({ client, thread: threadsByClient.get(client.id) }))
  }, [clients, threads, user?.id, targetClientId])
  const normalize = (value) =>
    String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim()
  const filteredRecipients = recipients.filter(({ client }) =>
    normalize(
      [
        clientDisplayName(client),
        client.id,
        client.uniqueCode,
        client.anonCode,
        client.displayName,
      ].join(' '),
    ).includes(normalize(search)),
  )
  const activeRecipient = recipients.find((recipient) => recipient.client.id === clientId)
  const addSystemEvent = useAddSystemEvent(activeRecipient?.thread?.id)

  async function sendToChat() {
    if (!course || !activeRecipient?.thread || sending) return
    setSending(true)
    try {
      const { apiFetch } = await import('@/core/http/httpClient')
      await apiFetch('/curricula/enroll', {
        method: 'POST',
        body: JSON.stringify({ curriculumId: course.id, clientId, counselorId: user.id }),
      })
      await addSystemEvent.mutateAsync({
        kind: 'curriculum',
        title: course.title,
        linkTarget: `/therapist/clients/${encodeURIComponent(clientId)}/courses/${encodeURIComponent(course.id)}`,
      })
      setActiveThread({
        threadId: activeRecipient.thread.id,
        clientId,
        clientAlias: activeRecipient.thread.clientAlias,
      })
      notify.success('Đã gửi chương trình vào chat', {
        description: `Chương trình "${course.title}" đã được gửi tới khách hàng.`,
      })
      onClose()
      navigate('/therapist/chat')
    } catch (err) {
      notify.error(err?.message || 'Không gửi được chương trình vào chat.')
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
            Gửi {course?.title} vào chat. Khách hàng có thể mở xem chi tiết và chọn “Tham gia lộ
            trình” trên trang chương trình trước khi bạn đặt lịch.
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
            <Label htmlFor="send-curriculum-client" required className="text-slate-700">
              Khách hàng được phân công
            </Label>
            <Input
              aria-label="Tìm khách hàng theo biệt danh hoặc mã định danh"
              placeholder="Tìm theo biệt danh hoặc @mã định danh…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Select value={clientId} onValueChange={setClientId} disabled={!!targetClientId}>
              <SelectTrigger id="send-curriculum-client" required>
                <SelectValue placeholder="Chọn khách hàng">
                  {activeRecipient
                    ? `${clientDisplayName(activeRecipient.client)}${activeRecipient.client.uniqueCode ? ` · ${activeRecipient.client.uniqueCode}` : ''}`
                    : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {filteredRecipients.map(({ client }) => (
                  <SelectItem key={client.id} value={client.id}>
                    {clientDisplayName(client)}
                    {client.uniqueCode ? ` · ${client.uniqueCode}` : ''}
                  </SelectItem>
                ))}
                {!filteredRecipients.length && (
                  <p className="p-3 text-sm text-slate-500">Không tìm thấy khách hàng phù hợp.</p>
                )}
              </SelectContent>
            </Select>
          </div>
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
