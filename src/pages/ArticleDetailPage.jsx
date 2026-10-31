import { Link, useParams } from 'react-router-dom'

import { useArticle } from '@/features/articles/data/useArticles'
import { ArticleView } from '@/features/articles/ui/ArticleView'

/**
 * @file ArticleDetailPage — Chi tiết bài viết.
 *
 * Dùng cho cả route public `/articles/:id` và client `/client/articles/:id`.
 * Back link tự detect context từ URL hiện tại (có `/client/` prefix hay không).
 * Phần hiển thị nằm ở `ArticleView` (dùng chung với nút "Xem trước" của admin).
 */
export function ArticleDetailPage() {
  const { id } = useParams()
  const { data: article, isLoading, isError } = useArticle(id)

  // Tính trực tiếp từ window.location — giá trị không đổi trong phiên.
  const isClient = window.location.pathname.startsWith('/client')
  const backTo = isClient ? '/client/articles' : '/articles'

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-[14px] text-slate-500">Đang tải…</p>
      </div>
    )
  }

  if (isError || !article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-[22px] font-medium text-slate-400">Không tìm thấy bài viết.</p>
        <Link
          to={backTo}
          className="mt-4 inline-flex items-center gap-1 text-[14px] text-brand-700 hover:underline"
        >
          ← Quay lại
        </Link>
      </div>
    )
  }

  return (
    <article className="relative">
      <style>{`
        @keyframes ed-rise {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ed-fade {
          from { opacity: 0; } to { opacity: 1; }
        }
        .ed-rise { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade { animation: ed-fade 0.6s ease-out both; }
      `}</style>
      <ArticleView article={article} backTo={backTo} />
    </article>
  )
}
