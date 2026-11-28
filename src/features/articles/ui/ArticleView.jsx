import { Link } from 'react-router-dom'

import { sanitizeArticleHtml } from '../domain/articleContent'

import { initials } from '@/core/format/initials'
import { SmartImage } from '@/core/uploads/SmartImage'

/** Article presentation shared by the reading page and admin preview. */
export function ArticleView({ article, backTo }) {
  return (
    <div className="mx-auto w-full max-w-4xl py-8 sm:py-10">
      <header className="px-4 sm:px-8">
        {backTo && (
          <Link
            to={backTo}
            className="mb-6 inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 hover:underline"
          >
            ← Quay lại thư viện
          </Link>
        )}
        <p className="text-sm font-semibold text-brand-700">{article.category}</p>
        <h1 className="mt-3 text-balance text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-[40px]">
          {article.title}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
          {article.author && <span>{article.author}</span>}
          <span>{article.readTime} phút đọc</span>
        </div>
      </header>

      <div className="mx-4 mt-8 overflow-hidden rounded-lg bg-slate-100 sm:mx-8">
        <SmartImage
          src={article.image}
          alt={article.title}
          fallbackInitials={initials(article.title)}
          w={1200}
          h={600}
          crop="fill"
          className="aspect-[2/1] w-full object-cover"
        />
      </div>

      <section className="px-4 py-8 sm:px-8 sm:py-10">
        {article.excerpt && (
          <blockquote className="mb-8 border-l-4 border-brand-600 bg-brand-50 py-4 pl-5 pr-4 text-base leading-relaxed text-slate-700">
            {article.excerpt}
          </blockquote>
        )}
        <div
          className="article-content"
          dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(article.body) }}
        />
        {backTo && (
          <div className="mt-10 border-t border-slate-200 pt-6">
            <Link
              to={backTo}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 hover:underline"
            >
              ← Xem thêm bài viết
            </Link>
          </div>
        )}
      </section>
    </div>
  )
}
