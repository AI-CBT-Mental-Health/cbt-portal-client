import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { initials } from '@/core/format/initials'
import { SmartImage } from '@/core/uploads/SmartImage'
import { useArticles } from '@/features/articles/data/useArticles'
import { ListPagination } from '@/features/list-view/ui/ListPagination'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'
import { useGridColumns } from '@/shared/hooks/useGridColumns'

/**
 * @file ClientArticlesPage — bài viết gợi ý cho client.
 *
 * Apple layout: header chuẩn, một bài nổi bật dạng thẻ ảnh lớn bo góc, các bài
 * còn lại là lưới thẻ `.cbt-surface`. Ảnh zoom chậm khi hover (trang trí),
 * thẻ phản hồi tức thì khi nhấn.
 */
function ArticleMeta({ author, readTime }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
      <span className="font-medium text-slate-800">{author}</span>
      <span aria-hidden="true">·</span>
      <span>{readTime} phút đọc</span>
    </div>
  )
}

function FeaturedArticle({ article }) {
  return (
    <Link
      to={`/client/articles/${article.id}`}
      className="cbt-surface cbt-reveal group grid overflow-hidden transition-transform duration-100 active:scale-[0.99] md:grid-cols-12"
    >
      <div className="relative h-64 overflow-hidden bg-slate-100 md:col-span-7 md:h-auto md:min-h-[22rem]">
        <SmartImage
          src={article.image}
          alt={article.title}
          fallbackInitials={initials(article.title)}
          w={900}
          h={600}
          crop="fill"
          className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-soft)] motion-safe:group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-col justify-center gap-4 p-6 sm:p-8 md:col-span-5">
        <p className="text-sm font-semibold text-brand-700">Bài nổi bật · {article.category}</p>
        <h2 className="text-balance text-2xl font-semibold leading-[1.15] tracking-[-0.02em] text-slate-900 sm:text-3xl">
          {article.title}
        </h2>
        <p className="line-clamp-4 text-[15px] leading-relaxed text-slate-600">
          {article.excerpt || article.description}
        </p>
        <ArticleMeta author={article.author} readTime={article.readTime} />
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
          Đọc tiếp
          <ArrowRight
            className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  )
}

function ArticleCard({ article }) {
  return (
    <li className="cbt-reveal">
      <Link
        to={`/client/articles/${article.id}`}
        className="cbt-surface group flex h-full flex-col overflow-hidden transition-transform duration-100 active:scale-[0.98]"
      >
        <div className="relative h-44 w-full overflow-hidden bg-slate-100">
          <SmartImage
            src={article.image}
            alt={article.title}
            fallbackInitials={initials(article.title)}
            w={600}
            h={380}
            crop="fill"
            className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-soft)] motion-safe:group-hover:scale-[1.05]"
          />
        </div>
        <div className="flex flex-1 flex-col gap-2 p-5">
          <p className="text-xs font-semibold text-brand-700">{article.category}</p>
          <h3 className="text-lg font-semibold leading-snug tracking-[-0.01em] text-slate-900">
            {article.title}
          </h3>
          {article.excerpt && (
            <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">{article.excerpt}</p>
          )}
          <div className="mt-auto pt-2">
            <ArticleMeta author={article.author} readTime={article.readTime} />
          </div>
        </div>
      </Link>
    </li>
  )
}

export function ClientArticlesPage() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const columns = useGridColumns({ sm: 2, md: 2, lg: 3 })
  const { data, isLoading, isFetching } = useArticles(page, pageSize)
  const articles = data?.items ?? []
  const [hero, ...rest] = articles

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 py-6 sm:py-8">
      <ClientPageHeader
        title="Bài viết dành cho bạn"
        description="Tuyển chọn dựa trên nhu cầu và mục tiêu trị liệu của bạn."
      />

      {isLoading ? (
        <p className="py-10 text-center text-sm text-slate-500" role="status">
          Đang tải…
        </p>
      ) : articles.length === 0 ? (
        <p className="cbt-surface px-6 py-12 text-center text-sm text-slate-600">
          Chưa có bài viết nào.
        </p>
      ) : (
        <>
          {hero && <FeaturedArticle article={hero} />}
          {rest.length > 0 && (
            <ScrollView
              key={page}
              label="Danh sách bài viết"
              items={rest}
              columns={columns}
              renderPage={(items) => (
                <ul
                  className="grid auto-rows-fr items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3"
                  role="list"
                >
                  {items.map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </ul>
              )}
            />
          )}
          <ListPagination
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            page={page}
            total={data?.total ?? 0}
            onPageChange={setPage}
            isFetching={isFetching}
          />
        </>
      )}
    </div>
  )
}
