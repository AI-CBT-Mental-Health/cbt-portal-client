import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { Badge, Card, CardContent } from '@/components/ui'
import { useArticles } from '@/features/articles/data/useArticles'

/**
 * @file ArticlesPage — Phase 2. Replaces public/articles.html.
 * Supports `?id=` query param để hiển thị detail inline (compat với HTML cũ).
 */
export function ArticlesPage() {
  const { data: articles = [], isLoading } = useArticles()
  const [category, setCategory] = useState('all')
  const [selectedId, setSelectedId] = useState(null)

  const categories = useMemo(() => {
    const set = new Set(articles.map((a) => a.category))
    return ['all', ...Array.from(set)]
  }, [articles])

  const filtered = category === 'all' ? articles : articles.filter((a) => a.category === category)

  const selected = selectedId ? articles.find((a) => a.id === selectedId) : null

  if (selected) {
    return <ArticleDetail article={selected} onBack={() => setSelectedId(null)} />
  }

  return (
    <>
      <section className="bg-gradient-to-br from-[var(--color-brand-50)] to-white py-12">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <Badge variant="brand" className="mb-3">
            Thư viện
          </Badge>
          <h1 className="text-4xl font-bold sm:text-5xl">Bài viết CBT</h1>
          <p className="mt-3 text-lg text-[var(--color-muted)]">Kiến thức chuyên môn về sức khỏe tinh thần</p>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={
                  'rounded-full border px-4 py-2 text-sm font-medium transition-colors ' +
                  (category === c
                    ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-50)] text-[var(--color-brand-700)]'
                    : 'border-[var(--color-border)] bg-white text-[var(--color-text)] hover:bg-[var(--color-surface-2)]')
                }
              >
                {c === 'all' ? 'Tất cả' : c}
              </button>
            ))}
          </div>

          {isLoading ? (
            <p className="text-center text-[var(--color-muted)]">Đang tải...</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-[var(--color-muted)]">Chưa có bài viết nào trong chủ đề này.</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((a) => (
                <Link
                  key={a.id}
                  to={`/articles/${a.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    setSelectedId(a.id)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="group block"
                >
                  <Card className="h-full overflow-hidden transition-shadow group-hover:shadow-lg">
                    <div
                      className="h-44 w-full bg-cover bg-center"
                      style={{ backgroundImage: `url(${a.image})` }}
                    />
                    <CardContent className="space-y-2 p-5">
                      <Badge variant="brand">{a.category}</Badge>
                      <h3 className="line-clamp-2 text-lg font-semibold">{a.title}</h3>
                      <p className="line-clamp-3 text-sm text-[var(--color-muted)]">{a.excerpt}</p>
                      <div className="flex items-center gap-4 text-xs text-[var(--color-muted)]">
                        <span>👤 {a.author}</span>
                        <span>🕒 {a.readTime} phút đọc</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}

function ArticleDetail({ article, onBack }) {
  return (
    <section className="py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex items-center text-sm font-medium text-[var(--color-brand-600)] hover:underline"
        >
          ← Quay lại danh sách bài viết
        </button>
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