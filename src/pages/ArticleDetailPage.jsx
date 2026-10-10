import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Clock, User as UserIcon, BookOpen } from 'lucide-react'

import { Badge, Card, CardContent, DecorativeBlob } from '@/components/ui'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { SmartImage } from '@/core/uploads/SmartImage'
import { initials } from '@/core/format/initials'
import { useArticle } from '@/features/articles/data/useArticles'

/**
 * @file ArticleDetailPage — Chi tiết bài viết với hero overlay + blockquote style.
 */
export function ArticleDetailPage() {
  const { id } = useParams()
  const { data: article, isLoading, error } = useArticle(id)

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-center text-[var(--color-muted)]">Đang tải...</p>
      </div>
    )
  }
  if (error || !article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="text-xl font-semibold">Không tìm thấy bài viết</h2>
        <Link to="/articles" className="mt-4 inline-flex items-center gap-1 text-brand-600 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Quay lại danh sách
        </Link>
      </div>
    )
  }

  return (
    <article>
      {/* Hero với gradient overlay */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <SmartImage
            src={article.image}
            alt=""
            fallbackInitials={initials(article.title)}
            w={1200}
            h={600}
            crop="fill"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/50 to-black/80" />
        </div>
        <div className="relative mx-auto max-w-3xl px-4 py-20 text-white sm:px-6 lg:px-8">
          <Link
            to="/articles"
            className="mb-6 inline-flex items-center gap-1 text-sm text-white/80 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Quay lại danh sách bài viết
          </Link>
          <Badge variant="brand" className="mb-4 bg-white/90 text-brand-700">
            <BookOpen className="h-3 w-3" /> {article.category}
          </Badge>
          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
            {article.title}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-white/80">
            <span className="flex items-center gap-1.5">
              <UserIcon className="h-4 w-4" /> {article.author}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" /> {article.readTime} phút đọc
            </span>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Card>
            <CardContent className="p-6 sm:p-8">
              {article.excerpt && (
                <blockquote className="mb-6 border-l-4 border-brand-400 bg-brand-50/50 p-4 italic text-[var(--color-text)]">
                  {article.excerpt}
                </blockquote>
              )}
              <div
                className="prose prose-slate max-w-none leading-relaxed"
                dangerouslySetInnerHTML={{ __html: article.body }}
              />
            </CardContent>
          </Card>

          <div className="mt-10 text-center">
            <Link to="/articles" className="cbt-btn-outline-pill">
              <ArrowLeft className="h-4 w-4" /> Xem thêm bài viết
            </Link>
          </div>
        </div>
      </section>
    </article>
  )
}
