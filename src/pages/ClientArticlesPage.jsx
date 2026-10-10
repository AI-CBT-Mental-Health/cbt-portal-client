import { Link } from 'react-router-dom'
import { Clock, User as UserIcon } from 'lucide-react'

import {
  Badge,
  Card,
  CardContent,
  SectionHeading,
} from '@/components/ui'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { SmartImage } from '@/core/uploads/SmartImage'
import { initials } from '@/core/format/initials'
import { useArticles } from '@/features/articles/data/useArticles'

/**
 * @file ClientArticlesPage — recommended articles cho client.
 */
export function ClientArticlesPage() {
  const { data: articles = [], isLoading } = useArticles()
  const recommended = articles.slice(0, 6)

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Thư viện</h6>
        <h4>Bài viết <em>gợi ý</em> cho bạn</h4>
        <p>Các bài viết được tuyển chọn dựa trên nhu cầu và mục tiêu trị liệu của bạn.</p>
      </div>

      {isLoading ? (
        <p className="text-center text-[var(--color-muted)]">Đang tải...</p>
      ) : (
        <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recommended.map((a) => (
            <Link key={a.id} to={`/articles/${a.id}`} className="group block">
              <Card interactive className="h-full overflow-hidden">
                <div className="relative h-32 w-full overflow-hidden bg-brand-50">
                  <SmartImage
                    src={a.image}
                    alt={a.title}
                    fallbackInitials={initials(a.title)}
                    w={400}
                    h={300}
                    crop="fill"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <CardContent className="p-4">
                  <Badge variant="brand" className="mb-2">{a.category}</Badge>
                  <h3 className="line-clamp-2 text-sm font-bold transition-colors group-hover:text-brand-700">
                    {a.title}
                  </h3>
                  <div className="mt-2 flex items-center gap-3 text-xs text-[var(--color-muted)]">
                    <span className="flex items-center gap-1">
                      <UserIcon className="h-3 w-3" /> {a.author}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {a.readTime} phút
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
