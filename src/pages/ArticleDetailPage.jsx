import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { toCdnUrl } from '@/core/uploads/cloudinary'
import { SmartImage } from '@/core/uploads/SmartImage'
import { initials } from '@/core/format/initials'
import { useArticle } from '@/features/articles/data/useArticles'

/**
 * @file ArticleDetailPage — Chi tiết bài viết.
 *
 * Dùng cho cả route public `/articles/:id` và client `/client/articles/:id`.
 * Back link tự detect context từ URL hiện tại (có `/client/` prefix hay không).
 */
export function ArticleDetailPage() {
  const { id } = useParams()
  const { data: article, isLoading, error } = useArticle(id)

  // Detect xem page đang ở public hay client context.
  // Tính trực tiếp từ window.location — giá trị không đổi trong phiên,
  // không cần state.
  const isClient = window.location.pathname.startsWith('/client')

  const backTo = isClient ? '/client/articles' : '/articles'

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-[14px] text-slate-500">Đang tải…</p>
      </div>
    )
  }

  if (error || !article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p
          className="text-[22px] font-medium text-slate-400"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Không tìm thấy bài viết.
        </p>
        <Link to={backTo} className="mt-4 inline-flex items-center gap-1 text-[14px] text-brand-700 hover:underline">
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

      <div className="mx-auto max-w-3xl">
        {/* ─── Hero image + overlay ─── */}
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
            <Link
              to={backTo}
              className="mb-4 inline-flex items-center gap-1 text-[12px] text-white/80 transition hover:text-white"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M13 8H3M7 4l-4 4 4 4" />
              </svg>
              Quay lại
            </Link>

            <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/60">
              {article.category}
            </div>
            <h1
              className="mt-2 text-[32px] font-medium leading-[1.1] tracking-[-0.02em] text-white"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {article.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-white/70">
              <span>{article.author}</span>
              <span>·</span>
              <span>{article.readTime} phút đọc</span>
            </div>
          </div>
        </section>

        {/* ─── Content ─── */}
        <section className="ed-fade border-t border-slate-200 py-10 px-6 sm:px-10" style={{ animationDelay: '120ms' }}>
          {article.excerpt && (
            <blockquote
              className="mb-8 border-l-4 border-slate-300 pl-5 text-[17px] leading-relaxed text-slate-600"
              style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}
            >
              {article.excerpt}
            </blockquote>
          )}

          <div
            className="text-[16px] leading-[1.8] text-slate-700"
            dangerouslySetInnerHTML={{ __html: article.body }}
          />

          <div className="mt-12 border-t border-slate-200 pt-6 text-center">
            <Link
              to={backTo}
              className="inline-flex items-center gap-1 border-b-2 border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
            >
              ← Xem thêm bài viết
            </Link>
          </div>
        </section>
      </div>
    </article>
  )
}
