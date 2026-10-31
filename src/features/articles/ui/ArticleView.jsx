import { Link } from 'react-router-dom'

import { sanitizeArticleHtml } from '../domain/articleContent'

import { initials } from '@/core/format/initials'
import { SmartImage } from '@/core/uploads/SmartImage'

function BackLink({ to, className, children }) {
  if (!to) return null
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  )
}

/**
 * Article presentation shared by the public page and the admin preview, so the
 * preview is exactly what readers will see. Body HTML is sanitised here, at the
 * single place it is injected into the DOM.
 *
 * @param {object} props
 * @param {{title: string, category?: string, author?: string|null, readTime?: number,
 *   excerpt?: string|null, body?: string|null, image?: string|null}} props.article
 * @param {string} [props.backTo] - back link target; omitted in preview
 */
export function ArticleView({ article, backTo }) {
  return (
    <div className="mx-auto max-w-3xl">
      <section className="ed-rise relative overflow-hidden">
        <div className="relative h-72 w-full overflow-hidden bg-slate-100 sm:h-96">
          <SmartImage
            src={article.image}
            alt={article.title}
            fallbackInitials={initials(article.title)}
            w={1200}
            h={600}
            crop="fill"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/40 to-black/70" />
        </div>

        <div className="absolute inset-0 flex flex-col justify-end px-6 pb-8 sm:px-10 sm:pb-10">
          <BackLink
            to={backTo}
            className="mb-4 inline-flex items-center gap-1 text-[12px] text-white/80 transition hover:text-white"
          >
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M13 8H3M7 4l-4 4 4 4" />
            </svg>
            Quay lại
          </BackLink>

          <div className="text-[11px] font-medium text-white/60">{article.category}</div>
          <h1 className="mt-2 text-[32px] font-medium leading-[1.1] tracking-[-0.02em] text-white">
            {article.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-white/70">
            {article.author && (
              <>
                <span>{article.author}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{article.readTime} phút đọc</span>
          </div>
        </div>
      </section>

      <section
        className="ed-fade border-t border-slate-200 px-6 py-10 sm:px-10"
        style={{ animationDelay: '120ms' }}
      >
        {article.excerpt && (
          <blockquote className="mb-8 border-l-4 border-slate-300 pl-5 text-[17px] italic leading-relaxed text-slate-600">
            {article.excerpt}
          </blockquote>
        )}

        <div
          className="article-content"
          dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(article.body) }}
        />

        {backTo && (
          <div className="mt-12 border-t border-slate-200 pt-6 text-center">
            <Link
              to={backTo}
              className="inline-flex items-center gap-1 border-b-2 border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
            >
              ← Xem thêm bài viết
            </Link>
          </div>
        )}
      </section>
    </div>
  )
}
