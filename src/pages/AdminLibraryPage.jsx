import { Card, CardContent } from '@/components/ui'

/**
 * @file AdminLibraryPage.
 */
export function AdminLibraryPage() {
  const items = [
    { id: 1, title: 'Worksheet - Nhật ký suy nghĩ', type: 'PDF' },
    { id: 2, title: 'Audio - Hít thở 4-7-8', type: 'MP3' },
  ]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Thư viện tài liệu</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {items.map((it) => (
          <Card key={it.id}>
            <CardContent className="p-5">
              <span className="text-xs font-medium text-[var(--color-brand-700)]">{it.type}</span>
              <h3 className="mt-1 font-semibold">{it.title}</h3>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}