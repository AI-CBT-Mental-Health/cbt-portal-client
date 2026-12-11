import { useState } from 'react'

import {
  Button,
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
import { WorksheetTableEditor } from '@/features/curricula/ui/WorksheetTableEditor'

/**
 * @file Personal copy editor for a catalog worksheet.
 *
 * The counselor can rename the copy, adjust its description and tweak the
 * table structure (column labels, add/remove rows and columns) before the copy
 * is POSTed to `/handout-catalog`.
 *
 * Structure edits go through `worksheetStructure.js` — the same code the
 * assignment composer uses — so a new cell always gets a matching field and
 * the saved copy still passes the API's layout ↔ fields validation.
 */

/** Snapshot shape `WorksheetTableEditor` expects: `{ fields, layout }`. */
function draftFrom(handout) {
  return {
    title: handout?.title ?? '',
    description: handout?.description ?? '',
    structure: {
      fields: (handout?.fields ?? []).map((field) => ({ ...field })),
      layout: handout?.layout ?? null,
    },
  }
}

export function PersonalCopyEditor({
  handout,
  open,
  onOpenChange,
  onSubmit,
  isPending = false,
  error = null,
  isSuccess = false,
}) {
  // Mounted only while the dialog is open (caller keys it by handout id), so
  // the initial draft is always the handout being edited.
  const [draft, setDraft] = useState(() => draftFrom(handout))

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!handout) return
    onSubmit({
      ...handout,
      title: draft.title.trim(),
      description: draft.description.trim(),
      fields: draft.structure.fields,
      layout: draft.structure.layout ?? handout.layout ?? null,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Sửa bản sao cá nhân</DialogTitle>
          <DialogDescription>
            Điều chỉnh tiêu đề, mô tả và cấu trúc bảng trước khi lưu vào thư viện cá nhân.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="copy-title" required>
              Tiêu đề
            </Label>
            <Input
              id="copy-title"
              value={draft.title}
              required
              maxLength={500}
              onChange={(event) =>
                setDraft((current) => ({ ...current, title: event.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="copy-description">Mô tả</Label>
            <Textarea
              id="copy-description"
              value={draft.description}
              maxLength={2000}
              onChange={(event) =>
                setDraft((current) => ({ ...current, description: event.target.value }))
              }
            />
          </div>

          <WorksheetTableEditor
            snapshot={{
              handoutId: handout?.id ?? 'copy',
              title: draft.title,
              fields: draft.structure.fields,
              layout: draft.structure.layout,
            }}
            answers={{}}
            onChange={() => {}}
            onSnapshotChange={(next) =>
              setDraft((current) => ({
                ...current,
                structure: { fields: next.fields, layout: next.layout },
              }))
            }
          />

          {error && (
            <p role="alert" className="text-sm text-rose-700">
              Không thể lưu bản sao. Vui lòng thử lại.
            </p>
          )}
          {isSuccess && (
            <p role="status" className="text-sm text-emerald-700">
              Đã lưu bản sao vào thư viện cá nhân.
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Huỷ
            </Button>
            <Button type="submit" disabled={isPending || !draft.title.trim()}>
              {isPending ? 'Đang lưu…' : 'Lưu bản sao'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
