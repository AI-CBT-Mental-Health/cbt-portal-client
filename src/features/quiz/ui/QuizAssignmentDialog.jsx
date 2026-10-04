/**
 * @file QuizAssignmentDialog.jsx — modal wrapper của QuizBuilder.
 *
 * Khi therapist click "Tạo bài tập" hoặc "Giao bài tập":
 * - Mở modal
 * - Pre-fill từ courseContext (title, sessions)
 * - On submit → save quiz + create assignment
 */

import { useState } from 'react'
import { X } from 'lucide-react'

import { Button, Card } from '@/components/ui'

import { QuizBuilder } from './QuizBuilder'

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {function} props.onSubmit - (quiz, assignment) => void
 * @param {object} props.courseContext - { title, sessions }
 */
export function QuizAssignmentDialog({ open, onClose, onSubmit, courseContext }) {
  const [step, setStep] = useState('builder')

  if (!open) return null

  const handleSave = (quiz) => {
    onSubmit?.(quiz, null)
    onClose?.()
  }

  const handleAssign = (quiz) => {
    onSubmit?.(quiz, {
      therapistId: 'therapist-1',
      clientId: 'client-default',
      dueDate: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
      status: 'assigned',
    })
    onClose?.()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <Card
        className="max-h-[90vh] w-full max-w-5xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-4">
          <div>
            <h3 className="text-lg font-bold">
              Tạo bài tập{courseContext?.title ? ` cho "${courseContext.title}"` : ''}
            </h3>
            <p className="text-xs text-[var(--color-muted)]">
              14 dạng câu hỏi · Tạo thủ công hoặc import từ Excel/AI
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-4">
          <QuizBuilder
            initialQuiz={{
              title: courseContext?.title ? `${courseContext.title} — Quiz` : '',
            }}
            courseContext={courseContext}
            onSave={handleSave}
            onAssign={handleAssign}
          />
        </div>
      </Card>
    </div>
  )
}