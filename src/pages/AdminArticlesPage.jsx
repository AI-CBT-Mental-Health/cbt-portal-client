import { Edit, Trash2 } from 'lucide-react'

import { Badge, Button, Card, CardContent, SectionHeading } from '@/components/ui'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { useArticles } from '@/features/articles/data/useArticles'

/**
 * @file AdminArticlesPage — articles manager với design soul.
 */
export function AdminArticlesPage() {
  const { data: articles = [] } = useArticles()
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>CMS</h6>
        <h4>Quản lý <em>bài viết</em></h4>
        <p>Tạo, sửa, xuất bản các bài viết trong thư viện.</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="cbt-stagger space-y-2">
            {articles.slice(0, 8).map((a) => (
              <div
                key={a.id}
                className="group flex items-center gap-4 rounded-lg border border-[var(--color-border)] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm"
              >
                <img
                  src={toCdnUrl(a.image, { w: 100, h: 100, crop: 'fill' })}
                  alt=""
                  className="h-14 w-14 shrink-0 rounded-md object-cover"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="truncate font-semibold">{a.title}</h3>
                  <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                    {a.author} · {a.category} · {a.readTime} phút
                  </p>
                </div>
                <Badge variant="success">Đã xuất bản</Badge>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" aria-label="Sửa">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Xóa">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
