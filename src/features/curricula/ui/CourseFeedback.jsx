import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'

import { Button, Textarea } from '@/components/ui'
import { notify } from '@/components/ui/notify'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { apiFetch } from '@/core/http/httpClient'
import { useAuthStore } from '@/stores/authStore'

export function CourseFeedback({ courseId }) {
  const commentId = useId()
  const ratingId = useId()
  const role = useAuthStore((state) => state.user?.role)
  const cache = useQueryClient()
  const [rating, setRating] = useState('5')
  const [comment, setComment] = useState('')
  const key = ['curriculum-feedback', courseId, role]
  const feedback = useQuery({
    queryKey: key,
    queryFn: () => apiFetch(`curricula/${encodeURIComponent(courseId)}/feedback`),
  })
  const save = useMutation({
    mutationFn: () =>
      apiFetch(`curricula/${encodeURIComponent(courseId)}/feedback`, {
        method: 'PUT',
        body: { rating: Number(rating), comment },
      }),
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: key })
      notify.success('Đã lưu đánh giá.')
    },
    onError: (error) => {
      notify.error(error?.message || 'Không lưu được đánh giá. Vui lòng thử lại.')
    },
  })
  return (
    <div className="space-y-4">
      {feedback.isLoading ? (
        <p role="status">Đang tải đánh giá…</p>
      ) : feedback.isError ? (
        <p role="alert">
          Không tải được đánh giá.{' '}
          <button type="button" className="underline" onClick={() => feedback.refetch()}>
            Thử lại
          </button>
        </p>
      ) : feedback.data?.reviews?.length ? (
        <ul className="space-y-3">
          {feedback.data.reviews.map((review) => (
            <li key={review.id} className="space-y-2 rounded-xl border border-slate-200 p-4">
              <p className="font-semibold">
                {review.rating}/5 sao · {review.therapistName}
              </p>
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{review.comment}</p>
              <p className="text-xs text-slate-500">
                {review.authorName} · {new Date(review.reviewedAt).toLocaleDateString('vi-VN')}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-slate-500">Chưa có đánh giá từ thân chủ đã hoàn thành chương trình.</p>
      )}
      {role === 'client' && feedback.data?.eligible && (
        <form
          className="space-y-3 rounded-xl bg-slate-50 p-4"
          onSubmit={(event) => {
            event.preventDefault()
            save.mutate()
          }}
        >
          <p className="font-semibold">
            {feedback.data.myReview
              ? 'Cập nhật đánh giá của bạn'
              : 'Đánh giá người phụ trách sau khi hoàn thành chương trình'}
          </p>
          <p className="text-xs text-slate-500">
            Đánh giá sẽ được hiển thị tại đây với tên ẩn danh. Tránh ghi thông tin sức khỏe riêng
            tư.
          </p>
          {feedback.data.myReview && (
            <p>
              Đánh giá đã gửi: {feedback.data.myReview.rating}/5 · {feedback.data.myReview.comment}
            </p>
          )}
          <div className="space-y-2">
            <label htmlFor={ratingId} className="block">
              Mức độ hài lòng
            </label>
            <Select value={rating} onValueChange={setRating}>
              <SelectTrigger id={ratingId} className="w-32" aria-label="Mức độ hài lòng">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[5, 4, 3, 2, 1].map((value) => (
                  <SelectItem key={value} value={String(value)}>
                    {value} sao
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label htmlFor={commentId} className="block">
            Cảm nhận của bạn{' '}
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
            <Textarea
              id={commentId}
              required
              maxLength={2000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>
          <Button type="submit" disabled={save.isPending || !comment.trim()}>
            {save.isPending ? 'Đang gửi…' : 'Gửi đánh giá'}
          </Button>
        </form>
      )}
      {role === 'client' && feedback.data && !feedback.data.eligible && (
        <p className="text-xs text-slate-500">
          Hoàn thành 100% chương trình để đánh giá người phụ trách.
        </p>
      )}
    </div>
  )
}
