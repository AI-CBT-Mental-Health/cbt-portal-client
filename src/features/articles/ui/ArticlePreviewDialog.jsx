import { ArticleView } from './ArticleView'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui'

/**
 * Full-width preview of an unsaved article using the same `ArticleView` as the
 * public page.
 *
 * @param {{article: object, onClose: () => void}} props
 */
export function ArticlePreviewDialog({ article, onClose }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl gap-0 p-0">
        <DialogHeader className="border-b border-slate-200 px-6 py-4">
          <DialogTitle>Xem trước bài viết</DialogTitle>
          <DialogDescription>
            Bản xem trước chưa được lưu — đây là giao diện người đọc sẽ thấy.
          </DialogDescription>
        </DialogHeader>
        <div className="bg-[var(--color-bg)] py-6">
          <ArticleView article={article} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
