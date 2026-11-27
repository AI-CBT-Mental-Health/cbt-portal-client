import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { Button } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'

export function LessonWorksheet({ exercise }) {
  const [answer, setAnswer] = useState(() => {
    if (typeof exercise.answer === 'string') {
      try {
        return JSON.parse(exercise.answer)?.text || ''
      } catch {
        return ''
      }
    }
    return exercise.answer?.text || ''
  })
  const cache = useQueryClient()
  const submit = useMutation({
    mutationFn: () =>
      apiFetch(`/exercises/${encodeURIComponent(exercise.id)}/submit`, {
        method: 'POST',
        body: { answer: { text: answer } },
      }),
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: ['learning'] })
      cache.invalidateQueries({ queryKey: ['homework'] })
    },
  })
  const [openedAt] = useState(() => Date.now())
  const closed =
    exercise.allowLateSubmission === false &&
    exercise.dueDate &&
    openedAt > new Date(`${exercise.dueDate}T23:59:59.999+07:00`).getTime()
  const submitted = ['submitted', 'graded'].includes(exercise.status) || submit.isSuccess
  return (
    <section className="cbt-surface space-y-4 p-6">
      <h3 className="font-semibold">{exercise.title}</h3>
      {exercise.description && (
        <p className="whitespace-pre-wrap text-sm text-slate-600">{exercise.description}</p>
      )}
      {exercise.dueDate && <p className="text-sm text-slate-500">Hạn nộp: {exercise.dueDate}</p>}
      <label className="block text-sm font-medium">
        Nội dung bài làm
        <textarea
          className="mt-2 min-h-40 w-full rounded-xl border p-3"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          disabled={submitted || closed || submit.isPending}
        />
      </label>
      {submitted ? (
        <p role="status" className="text-sm text-emerald-700">
          Đã nộp bài
        </p>
      ) : (
        <Button
          variant="brand"
          disabled={!answer.trim() || closed || submit.isPending}
          onClick={() => submit.mutate()}
        >
          {submit.isPending ? 'Đang nộp…' : 'Nộp bài tập'}
        </Button>
      )}
      {closed && !submitted && (
        <p role="status" className="text-sm text-amber-700">
          Đã hết hạn nộp bài. Không cho phép nộp trễ.
        </p>
      )}
      {submit.isError && (
        <p role="alert" className="text-sm text-red-600">
          {submit.error.message}
        </p>
      )}
      {exercise.gradeFeedback && (
        <p className="text-sm text-slate-600">Nhận xét: {exercise.gradeFeedback}</p>
      )}
    </section>
  )
}
