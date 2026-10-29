import { ArrowRight, Clock, User as UserIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { EditorialKeyframes, EditorialTabBar } from '@/components/ui/editorial'
import { PageHero, PageHeroStat } from '@/components/ui/page-hero'
import { initials } from '@/core/format/initials'
import { SmartImage } from '@/core/uploads/SmartImage'
import { useArticles } from '@/features/articles/data/useArticles'

/**
 * Không có fallback ảnh local cứng. Mọi bài viết đều có `image` do admin upload
 * qua Cloudinary; nếu thiếu thì `<SmartImage>` tự hiển thị initials.
 */

function ArticleMeta({ article }) {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
      <span className="inline-flex items-center gap-1.5">
        <UserIcon className="h-3.5 w-3.5" aria-hidden="true" /> {article.author}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="tabular-nums">{article.readTime}</span> phút đọc
      </span>
    </p>
  )
}

export function ArticlesPage() {
  const { data: articles = [], isLoading } = useArticles()
  const [category, setCategory] = useState('all')

  const categories = useMemo(() => {
    const set = new Set(articles.map((a) => a.category))
    return ['all', ...Array.from(set)]
  }, [articles])

  const filtered = category === 'all' ? articles : articles.filter((a) => a.category === category)

  const tabs = categories.map((c) => ({
    id: c,
    label: c === 'all' ? 'Tất cả' : c,
  }))

  const featured = filtered[0]
  const rest = filtered.slice(1)

  return (
    <>
      <EditorialKeyframes />

      <PageHero
        id="articles-title"
        eyebrow="Thư viện"
        title="Đọc và"
        em="áp dụng."
        description="Bài viết ngắn về CBT, giấc ngủ, lo âu và các kỹ năng bạn có thể thử ngay hôm nay."
        aside={<PageHeroStat value={articles.length} label="Bài viết" />}
      />

      <section className="bg-white pb-20 lg:pb-28" aria-label="Danh sách bài viết">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <EditorialTabBar
            tabs={tabs}
            active={category}
            onChange={setCategory}
            counter={{ count: filtered.length, suffix: `/ ${articles.length}` }}
          />

          {isLoading ? (
            <p className="py-16 text-center text-slate-600" role="status">
              Đang tải…
            </p>
          ) : filtered.length === 0 ? (
            <p className="py-16 text-center text-slate-600">Chưa có bài viết trong chủ đề này.</p>
          ) : (
            <>
              {featured && (
                <Link
                  to={`/articles/${featured.id}`}
                  className="ed-rise group mt-8 grid overflow-hidden rounded-3xl bg-slate-50 ring-1 ring-slate-900/5 transition-[transform,box-shadow,background-color] duration-150 hover:bg-white hover:shadow-lg active:scale-[0.99] lg:grid-cols-12"
                >
                  <SmartImage
                    src={featured.image}
                    alt={featured.title}
                    fallbackInitials={initials(featured.title)}
                    w={1000}
                    h={750}
                    crop="fill"
                    className="aspect-[4/3] w-full object-cover lg:col-span-7 lg:h-full"
                  />
                  <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-5 lg:p-10">
                    <p className="text-sm font-semibold text-brand-700">
                      Mới nhất · {featured.category}
                    </p>
                    <h2 className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-slate-900">
                      {featured.title}
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-slate-600">
                      {featured.excerpt}
                    </p>
                    <div className="mt-5">
                      <ArticleMeta article={featured} />
                    </div>
                    <span className="mt-6 inline-flex items-center gap-1.5 text-base font-semibold text-brand-700 transition-[gap] duration-150 group-hover:gap-2.5">
                      Đọc tiếp
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              )}

              {rest.length > 0 && (
                <ul className="cbt-stagger mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((a) => (
                    <li key={a.id} className="flex">
                      <Link
                        to={`/articles/${a.id}`}
                        className="group flex w-full flex-col overflow-hidden rounded-3xl bg-slate-50 ring-1 ring-slate-900/5 transition-[transform,box-shadow,background-color] duration-150 hover:bg-white hover:shadow-lg active:scale-[0.985]"
                      >
                        <SmartImage
                          src={a.image}
                          alt={a.title}
                          fallbackInitials={initials(a.title)}
                          w={600}
                          h={400}
                          crop="fill"
                          className="aspect-[3/2] w-full object-cover"
                        />
                        <div className="flex flex-1 flex-col p-6">
                          <p className="text-sm font-semibold text-brand-700">{a.category}</p>
                          <h3 className="mt-1 line-clamp-2 text-lg font-semibold leading-snug text-slate-900">
                            {a.title}
                          </h3>
                          <div className="mt-auto pt-4">
                            <ArticleMeta article={a} />
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </section>
    </>
  )
}
