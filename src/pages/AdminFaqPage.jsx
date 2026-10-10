import { Edit, Loader2, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Textarea,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'

export function AdminFaqPage() {
  const { useList, useCreate, useUpdate, useRemove } = useContentAdmin('faq')
  const { data: faqs = [], isLoading } = useList()
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const [editing, setEditing] = useState(null)

  const handleDelete = async (f) => {
    if (!window.confirm(`Xoá câu hỏi "${f.question}"?`)) return
    try {
      await deleteMut.mutateAsync({ id: f.id })
      notify.success('Đã xoá FAQ.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được FAQ.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="cbt-section-heading flex-1" data-divider="true">
          <h6>CMS</h6>
          <h4>Quản lý <em>FAQ</em></h4>
          <p>Câu hỏi thường gặp hiển thị trên landing page.</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Thêm câu hỏi
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          {isLoading ? (
            <p className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
            </p>
          ) : faqs.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Chưa có FAQ nào.</p>
          ) : (
            <ul className="cbt-stagger space-y-2">
              {faqs.map((f) => (
                <li
                  key={f.id}
                  className="group rounded-lg border border-[var(--color-border)] p-4 transition-all hover:border-brand-300 hover:shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{f.question}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-[var(--color-muted)]">
                        {f.answer}
                      </p>
                    </div>
                    <Badge variant="brand">{f.position ?? 0}</Badge>
                    <Button variant="ghost" size="icon" onClick={() => setEditing(f)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(f)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {editing && (
        <FaqModal
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          createMut={createMut}
          updateMut={updateMut}
        />
      )}
    </div>
  )
}

function FaqModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    question: initial?.question || '',
    answer: initial?.answer || '',
    position: initial?.position ?? 0,
  })
  useEffect(() => {
    if (initial) {
      setForm({
        question: initial.question || '',
        answer: initial.answer || '',
        position: initial.position ?? 0,
      })
    }
  }, [initial?.id])

  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (isNew) await createMut.mutateAsync({ ...form, position: Number(form.position) || 0 })
      else await updateMut.mutateAsync({ id: initial.id, ...form, position: Number(form.position) || 0 })
      notify.success(isNew ? 'Đã thêm FAQ.' : 'Đã cập nhật FAQ.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được FAQ.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm FAQ' : 'Sửa FAQ'}</DialogTitle>
          <DialogDescription>Câu hỏi và câu trả lời hiển thị trên landing.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="q">Câu hỏi *</Label>
            <Input id="q" value={form.question} onChange={(e) => update({ question: e.target.value })} required maxLength={500} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="a">Câu trả lời *</Label>
            <Textarea id="a" rows={4} value={form.answer} onChange={(e) => update({ answer: e.target.value })} required maxLength={4000} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pos">Thứ tự</Label>
            <Input id="pos" type="number" min={0} value={form.position} onChange={(e) => update({ position: e.target.value })} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Huỷ</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{isNew ? 'Thêm' : 'Lưu'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
