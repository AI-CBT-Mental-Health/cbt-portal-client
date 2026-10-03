import { Badge, Card, CardContent } from '@/components/ui'
import { useArticles } from '@/features/articles/data/useArticles'

/**
 * @file AdminArticlesPage.
 */
export function AdminArticlesPage() {
  const { data: articles = [] } = useArticles()
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Quản lý bài viết</h1>
      <div className="space-y-2">
        {articles.slice(0, 8).map((a) => (
          <Card key={a.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <h3 className="font-semibold">{a.title}</h3>
                <p className="text-sm text-[var(--color-muted)]">{a.author} · {a.category}</p>
              </div>
              <Badge variant="success">Đã xuất bản</Badge>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}