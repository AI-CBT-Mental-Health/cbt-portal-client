import { Badge, Card, CardContent } from '@/components/ui'
import { useArticles } from '@/features/articles/data/useArticles'

/**
 * @file ClientArticlesPage — recommended articles cho client.
 */
export function ClientArticlesPage() {
  const { data: articles = [], isLoading } = useArticles()
  const recommended = articles.slice(0, 6)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Bài viết gợi ý</h1>
      {isLoading ? (
        <p>Đang tải...</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recommended.map((a) => (
            <Card key={a.id}>
              <div className="h-32 w-full bg-cover bg-center" style={{ backgroundImage: `url(${a.image})` }} />
              <CardContent className="p-4">
                <Badge variant="brand" className="mb-2">{a.category}</Badge>
                <h3 className="line-clamp-2 text-sm font-semibold">{a.title}</h3>
                <p className="mt-1 text-xs text-[var(--color-muted)]">{a.readTime} phút đọc</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}