import { Link } from 'react-router-dom'

import { SmartImage } from '@/core/uploads/SmartImage'
import { initials } from '@/core/format/initials'
import { useArticles } from '@/features/articles/data/useArticles'

/**
 * @file ClientArticlesPage — recommended articles cho client.
 *
 * Design: editorial magazine — hero article ở đầu (lớn, full-width cover),
 * sau đó là list 2-cột editorial. Cảm hấy như 1 trang tạp chí: bài đầu
 * có lead paragraph serif, bài còn lại là abstract + meta.
 */
export function ClientArticlesPage() {
  const { data: articles = [], isLoading } = useArticles()
  const recommended = articles.slice(0, 6)
  const [hero, ...rest] = recommended

  return (
    <div className="relative">
      <style>{`
        @keyframes ed-rise {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ed-fade {
          from { opacity: 0; } to { opacity: 1; }
        }
        @keyframes ed-zoom {
          from { opacity: 0; transform: scale(1.04); }
          to   { opacity: 1; transform: scale(1); }
        }
        .ed-rise { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade { animation: ed-fade 0.6s ease-out both; }
        .ed-zoom { animation: ed-zoom 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
      `}</style>

      <div className="mx-auto max-w-5xl">
        {/* ─── Editorial header ─── */}
        <section className="ed-rise pb-6">
          <div className="mb-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
            <span className="h-px w-6 bg-slate-400" />
            <span>Thư viện · {articles.length} bài viết</span>
          </div>

          <h1
            className="text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Bài viết
            <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
              {' '}
              gợi ý
            </em>
            <br />
            cho bạn.
          </h1>

          <p
            className="ed-fade mt-5 max-w-2xl text-[15px] leading-relaxed text-slate-600"
            style={{ animationDelay: '180ms' }}
          >
            Tuyển chọn dựa trên nhu cầu và mục tiêu trị liệu của bạn.
          </p>
        </section>

        {isLoading ? (
          <p className="py-10 text-center text-[14px] text-slate-500">Đang tải…</p>
        ) : recommended.length === 0 ? (
          <p className="py-10 text-center text-[14px] text-slate-500">
            Chưa có bài viết nào.
          </p>
        ) : (
          <>
            {/* ─── Hero article (full-width) ─── */}
            {hero && (
              <Link
                to={`/client/articles/${hero.id}`}
                className="ed-zoom group block border-b border-slate-200 pb-10"
                style={{ animationDelay: '240ms' }}
              >
                <article className="grid gap-6 sm:grid-cols-12 sm:gap-8">
                  <div className="sm:col-span-7">
                    <div className="relative h-72 w-full overflow-hidden bg-slate-100 sm:h-80">
                      <SmartImage
                        src={hero.image}
                        alt={hero.title}
                        fallbackInitials={initials(hero.title)}
                        w={800}
                        h={500}
                        crop="fill"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-5 sm:py-2">
                    <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
                      Bài nổi bật · {hero.category}
                    </div>
                    <h2
                      className="mt-3 text-[32px] font-medium leading-[1.1] tracking-[-0.02em] text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {hero.title}
                    </h2>
                    <p
                      className="mt-4 text-[16px] leading-relaxed text-slate-600"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {hero.excerpt || hero.description}
                    </p>
                    <div className="mt-5 flex items-center gap-3 text-[12px] text-slate-500">
                      <span className="font-medium text-slate-700">{hero.author}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span>{hero.readTime} phút đọc</span>
                    </div>
                    <div className="mt-6 inline-flex items-center gap-1 border-b-2 border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition group-hover:border-brand-600 group-hover:text-brand-700">
                      Đọc tiếp
                      <svg
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                      >
                        <path d="M3 8h10M9 4l4 4-4 4" />
                      </svg>
                    </div>
                  </div>
                </article>
              </Link>
            )}

            {/* ─── Rest as 2-col editorial grid ─── */}
            {rest.length > 0 && (
              <ol className="mt-10 grid gap-x-10 gap-y-10 sm:grid-cols-2">
                {rest.map((a, i) => (
                  <li
                    key={a.id}
                    className="ed-rise border-b border-slate-100 pb-8"
                    style={{ animationDelay: `${300 + i * 60}ms` }}
                  >
                    <Link to={`/client/articles/${a.id}`} className="group block">
                      <div className="relative mb-4 h-40 w-full overflow-hidden bg-slate-100">
                        <SmartImage
                          src={a.image}
                          alt={a.title}
                          fallbackInitials={initials(a.title)}
                          w={400}
                          h={250}
                          crop="fill"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
                        {a.category}
                      </div>
                      <h3
                        className="mt-2 text-[22px] font-medium leading-[1.15] tracking-[-0.015em] text-slate-900"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {a.title}
                      </h3>
                      {a.excerpt && (
                        <p className="mt-3 text-[14px] leading-relaxed text-slate-600">
                          {a.excerpt}
                        </p>
                      )}
                      <div className="mt-4 flex items-center gap-3 text-[12px] text-slate-500">
                        <span className="font-medium text-slate-700">{a.author}</span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span>{a.readTime} phút</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </div>
    </div>
  )
}
