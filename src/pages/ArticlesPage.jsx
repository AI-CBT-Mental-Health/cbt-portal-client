import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock, User as UserIcon } from 'lucide-react'

import {
  Badge,
  Card,
  CardContent,
  DecorativeBlob,
  SectionHeading,
} from '@/components/ui'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { SmartImage } from '@/core/uploads/SmartImage'
import { initials } from '@/core/format/initials'
import { useArticles } from '@/features/articles/data/useArticles'

/**
 * @file ArticlesPage — Thư viện bài viết với design soul mới.
 * - Hero gradient wash với DecorativeBlobs
 * - Filter pills với .cbt-filter-pill utility
 * - Article cards với hover lift + image + category badge
 */
export function ArticlesPage() {
  const { data: articles = [], isLoading } = useArticles()
  const [category, setCategory] = useState('all')

  const categories = useMemo(() => {
    const set = new Set(articles.map((a) => a.category))
    return ['all', ...Array.from(set)]
  }, [articles])

  const filtered = category === 'all' ? articles : articles.filter((a) => a.category === category)

  return (
    <>
      {/* Hero */}
      <section className="cbt-hero">
        <DecorativeBlob color="primary" size="lg" position="top-right" opacity={0.16} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.14} />
        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <Badge variant="brand" className="mb-3">
            Thư viện
          </Badge>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Bài viết <span className="text-eduwell">CBT</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-[var(--color-muted)]">
            Kiến thức chuyên môn về sức khỏe tinh thần, được biên soạn bởi đội ngũ tham vấn viên
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Filter pills */}
          <div className="mb-10 flex flex-wrap items-center gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`cbt-filter-pill ${category === c ? 'active' : ''}`}
              >
                {c === 'all' ? 'Tất cả' : c}
              </button>
            ))}
          </div>

          {isLoading ? (
            <p className="text-center text-[var(--color-muted)]">Đang tải...</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-[var(--color-muted)]">
              Chưa có bài viết nào trong chủ đề này.
            </p>
          ) : (
            <div className="cbt-stagger grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((a) => (
                <Link
                  key={a.id}
                  to={`/articles/${a.id}`}
                  className="group block"
                >
                  <Card
                    interactive
                    className="h-full overflow-hidden border-[var(--color-border)] hover:border-brand-300"
                  >
                    <div className="relative h-48 w-full overflow-hidden bg-brand-50">
                      <SmartImage
                        src={a.image}
                        alt={a.title}
                        fallbackInitials={initials(a.title)}
                        w={600}
                        h={400}
                        crop="fill"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <Badge variant="brand" className="absolute left-3 top-3 bg-white/90 text-brand-700 shadow-sm">
                        {a.category}
                      </Badge>
                    </div>
                    <CardContent className="space-y-3 p-5">
                      <h3 className="line-clamp-2 text-lg font-bold transition-colors group-hover:text-brand-700">
                        {a.title}
                      </h3>
                      <p className="line-clamp-3 text-sm leading-relaxed text-[var(--color-muted)]">
                        {a.excerpt}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-[var(--color-muted)]">
                        <span className="flex items-center gap-1">
                          <UserIcon className="h-3 w-3" /> {a.author}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {a.readTime} phút
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 transition-all duration-200 group-hover:gap-2">
                        Đọc tiếp <ArrowRight className="h-3.5 w-3.5" />
                      </span>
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
