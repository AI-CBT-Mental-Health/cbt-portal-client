import { Link, useParams } from 'react-router-dom'

import { Badge } from '@/components/ui'
import { useArticle } from '@/features/articles/data/useArticles'

/**
 * @file ArticleDetailPage — Phase 2. Direct URL /articles/:id.
 */
export function ArticleDetailPage() {
  const { id } = useParams()
  const { data: article, isLoading, error } = useArticle(id)

  if (isLoading) {
    return <div className="mx-auto max-w-3xl px-4 py-12"><p className="text-center text-[var(--color-muted)]">Đang tải...</p></div>
  }
  if (error || !article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="text-xl font-semibold">Không tìm thấy bài viết</h2>
        <Link to="/articles" className="mt-4 inline-block text-[var(--color-brand-600)] hover:underline">
          ← Quay lại danh sách
        </Link>
      </div>
    )
  }

  return (
    <section className="py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Link to="/articles" className="mb-6 inline-flex items-center text-sm font-medium text-[var(--color-brand-600)] hover:underline">
          ← Quay lại danh sách bài viết
        </Link>
        <article>
          <Badge variant="brand" className="mb-3">{article.category}</Badge>
          <h1 className="text-3xl font-bold sm:text-4xl">{article.title}</h1>
          <div className="mt-4 flex items-center gap-4 text-sm text-[var(--color-muted)]">
            <span>👤 {article.author}</span>
            <span>🕒 {article.readTime} phút đọc</span>
          </div>
          <img src={article.image} alt={article.title} className="mt-6 h-64 w-full rounded-lg object-cover" />
          <div
            className="prose prose-slate mt-8 max-w-none"
            dangerouslySetInnerHTML={{ __html: article.body }}
          />
        </article>
      </div>
    </section>
  )
}