import { Download, FileText, Headphones, Music } from 'lucide-react'

import { Badge, Card, CardContent, SectionHeading } from '@/components/ui'

const ITEMS = [
  { id: 1, title: 'Worksheet - Nhật ký suy nghĩ', type: 'PDF', size: '120 KB', icon: FileText },
  { id: 2, title: 'Audio - Hít thở 4-7-8', type: 'MP3', size: '2.4 MB', icon: Music },
  { id: 3, title: 'Template - ABC Analysis', type: 'PDF', size: '85 KB', icon: FileText },
  { id: 4, title: 'Audio - Body scan', type: 'MP3', size: '5.1 MB', icon: Headphones },
  { id: 5, title: 'Worksheet - Mood tracker', type: 'PDF', size: '95 KB', icon: FileText },
  { id: 6, title: 'Template - Thought record', type: 'PDF', size: '110 KB', icon: FileText },
]

/**
 * @file AdminLibraryPage — library grid với design soul.
 */
export function AdminLibraryPage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Tài nguyên</h6>
        <h4>Thư viện <em>tài liệu</em></h4>
        <p>Worksheets, audio hướng dẫn và templates CBT cho client.</p>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((it) => {
          const Icon = it.icon
          return (
            <Card key={it.id} interactive className="group">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700 transition-transform duration-200 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="line-clamp-2 text-sm font-bold">{it.title}</h3>
                    <div className="mt-2 flex items-center gap-2">
                      <Badge variant="brand">{it.type}</Badge>
                      <span className="text-xs text-[var(--color-muted)]">{it.size}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 transition-all duration-200 group-hover:gap-2 hover:text-brand-700"
                >
                  <Download className="h-3.5 w-3.5" /> Tải xuống
                </button>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
