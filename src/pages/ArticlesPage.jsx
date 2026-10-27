import { Clock, User as UserIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { SmartImage } from '@/components/ui'
import {
  EditorialKeyframes,
  EditorialRow,
  EditorialRowList,
  EditorialTabBar,
} from '@/components/ui/editorial'
import { initials } from '@/core/format/initials'
import { useArticles } from '@/features/articles/data/useArticles'

/**
 * KHÔNG có fallback ảnh local cứng. Mọi bài viết đều có `image` do admin
 * upload qua Cloudinary; nếu thiếu thì `<SmartImage>` tự hiển thị initials
 * (xem `fallbackInitials`). Trước đây mình gán fallback `portrait-warm-1.jpg`
 * vô tình trỏ cùng 1 ảnh cho nhiều bài → gây trùng ảnh, sai semantic.
 */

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

      {/* Hero — magazine title */}
      <section className="border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:px-8">
          <div className="ed-rise flex items-end justify-between gap-6">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
                Thư viện
              </div>
              <h1
                className="mt-4 text-[64px] font-medium leading-[0.95] tracking-[-0.025em] text-slate-900 lg:text-[96px]"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Đọc &{' '}
                <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
                  áp dụng.
                </em>
              </h1>
            </div>
            <div className="hidden text-right sm:block">
              <div
                className="text-[64px] font-medium leading-none tracking-[-0.025em] text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {articles.length}
              </div>
              <div className="mt-2 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
                Bài viết
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tab filter */}
      <section className="border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <EditorialTabBar
            tabs={tabs}
            active={category}
            onChange={setCategory}
            counter={{ count: filtered.length, suffix: `/ ${articles.length}` }}
          />
        </div>
      </section>

      {isLoading ? (
        <div className="py-20 text-center text-[14px] text-slate-400">Đang tải…</div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center text-[14px] text-slate-400">
          Chưa có bài viết trong chủ đề này.
        </div>
      ) : (
        <>
          {/* Featured — bài đầu to, image trái, copy phải */}
          {featured && (
            <section className="border-b border-slate-200">
              <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8">
                <Link to={`/articles/${featured.id}`} className="ed-rise group lg:col-span-7">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <SmartImage
                      src={featured.image}
                      alt={featured.title}
                      fallbackInitials={initials(featured.title)}
                      w={800}
                      h={600}
                      crop="fill"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                    />
                  </div>
                </Link>
                <div
                  className="ed-fade flex flex-col justify-center lg:col-span-5"
                  style={{ animationDelay: '120ms' }}
                >
                  <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
                    Mới nhất · {featured.category}
                  </div>
                  <Link to={`/articles/${featured.id}`} className="group">
                    <h2
                      className="mt-3 text-[36px] font-medium leading-[1.1] tracking-[-0.02em] text-slate-900 transition group-hover:text-brand-700 lg:text-[44px]"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {featured.title}
                    </h2>
                  </Link>
                  <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
                    {featured.excerpt}
                  </p>
                  <div className="mt-6 flex items-center gap-3 text-[12px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <UserIcon className="h-3 w-3" /> {featured.author}
                    </span>
                    <span aria-hidden="true" className="h-px w-2 bg-slate-300" />
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {featured.readTime} phút
                    </span>
                  </div>
                  <Link
                    to={`/articles/${featured.id}`}
                    className="mt-6 inline-flex items-center gap-1 border-b-2 border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
                  >
                    Đọc tiếp →
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* Rest — row list nhỏ gọn */}
          <section className="py-12">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <EditorialRowList
                scroll="Danh sách bài viết"
                stagger={60}
                increment={40}
                className="border-t border-slate-200"
              >
                {rest.map((a) => (
                  <EditorialRow key={a.id} interactive>
                    <Link to={`/articles/${a.id}`} className="grid grid-cols-12 items-center gap-4">
                      <div className="col-span-2 sm:col-span-1">
                        <div className="aspect-square w-full overflow-hidden bg-slate-100">
                          <SmartImage
                            src={a.image}
                            alt={a.title}
                            fallbackInitials={initials(a.title)}
                            w={200}
                            h={200}
                            crop="fill"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </div>
                      <div className="col-span-10 sm:col-span-7">
                        <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">
                          {a.category}
                        </div>
                        <div
                          className="mt-1 line-clamp-1 text-[18px] font-medium text-slate-900"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          {a.title}
                        </div>
                        <div className="mt-1.5 flex items-center gap-3 text-[12px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <UserIcon className="h-3 w-3" /> {a.author}
                          </span>
                          <span aria-hidden="true" className="h-px w-2 bg-slate-300" />
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {a.readTime} phút
                          </span>
                        </div>
                      </div>
                      <div className="col-span-12 flex items-center justify-end text-[14px] font-medium text-slate-700 sm:col-span-4">
                        Đọc <span className="ml-2 transition group-hover:translate-x-1">→</span>
                      </div>
                    </Link>
                  </EditorialRow>
                ))}
              </EditorialRowList>
            </div>
          </section>
        </>
      )}
    </>
  )
}
