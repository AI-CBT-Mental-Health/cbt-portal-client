/**
 * @file KeyRotationConfirmDialog — xác nhận xoay khoá E2E (key rotation).
 *
 * ## Vì sao cần
 *
 * Xoay khoá (rotation) làm **lịch sử trước thời điểm này không còn đọc
 * được** — CK cũ đã wrap bằng khoá cũ. Vì vậy KHÔNG được cho thao tác này
 * đi một cách âm thầm:
 *
 * 1. Hiện rõ danh sách thứ sẽ mất.
 * 2. Bắt user gõ đúng 1 từ xác nhận.
 *
 * ## Từ xác nhận
 *
 * Cố định `XOA KHOA` — dễ nhớ nhưng đủ dài để không gõ nhầm.
 */
import { AlertTriangle, KeyRound } from 'lucide-react'
import { useState } from 'react'

import { ROTATION_CONFIRM_WORD, ROTATION_WARNINGS } from '../domain/keyRotation.js'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'

/**
 * Modal xác nhận xoay khoá.
 *
 * @param {Object} props
 * @param {boolean} props.open
 * @param {() => void} props.onCancel
 * @param {() => void|Promise<void>} props.onConfirm — thực thi rotation.
 */
export function KeyRotationConfirmDialog({ open, onCancel, onConfirm }) {
  const [typed, setTyped] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const confirmed = typed.trim() === ROTATION_CONFIRM_WORD

  async function handleConfirm() {
    if (!confirmed) return
    setSubmitting(true)
    try {
      await onConfirm()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setTyped('')
          onCancel()
        }
      }}
    >
      <DialogContent data-testid="key-rotation-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-amber-600" aria-hidden="true" />
            Xác nhận xoay khóa mã hoá
          </DialogTitle>
          <DialogDescription className="pt-2">
            Thao tác này tạo khóa mới. Khóa cũ sẽ không còn dùng được nữa.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[13px] leading-relaxed text-amber-900">
          {ROTATION_WARNINGS.map((w) => (
            <li key={w} className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{w}</span>
            </li>
          ))}
        </ul>

        <div>
          <Label htmlFor="rotation-confirm">
            Gõ <strong>{ROTATION_CONFIRM_WORD}</strong> để xác nhận
          </Label>
          <Input
            id="rotation-confirm"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={ROTATION_CONFIRM_WORD}
            autoComplete="off"
            spellCheck={false}
            className="mt-2"
            data-testid="key-rotation-confirm-input"
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={submitting}>
            Huỷ
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={!confirmed || submitting}
            data-testid="key-rotation-confirm-button"
          >
            {submitting ? 'Đang xoay khóa…' : 'Xoay khóa'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
