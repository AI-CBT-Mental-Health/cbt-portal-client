import {
  BookOpen,
  ClipboardList,
  Download,
  FileText,
  Heart,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

import { Alert, Badge, Card, CardContent, FileUpload } from '@/components/ui'
import { useHandouts } from '@/features/handouts/data/useHandouts'

const CATEGORY_META = {
  foundation: { label: 'Foundation', icon: BookOpen, color: 'bg-brand-100 text-brand-700' },
  thought_record: { label: 'Thought Record', icon: ClipboardList, color: 'bg-purple-100 text-purple-700' },
  relaxation: { label: 'Relaxation', icon: Heart, color: 'bg-pink-100 text-pink-700' },
  behavioral: { label: 'Behavioral', icon: Sparkles, color: 'bg-emerald-100 text-emerald-700' },
  safety: { label: 'Safety', icon: Heart, color: 'bg-red-100 text-red-700' },
  psychoeducation: { label: 'Psychoeducation', icon: BookOpen, color: 'bg-amber-100 text-amber-700' },
}

/**
 * @file AdminLibraryPage — handout library từ PDF Appendix A.
 *
 * Admin là chủ sở hữu thư viện handout: nơi DUY NHẤT tài liệu handout
 * (`scope='handout'`) được tải lên. Tham vấn viên chỉ xem/tải; muốn dùng lại
 * thì clone vào khoá của mình.
 */
export function AdminLibraryPage() {
  const { data } = useHandouts()
  const handouts = data?.handouts || []
  const categories = [...new Set(handouts.map((h) => h.category))]

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Tài nguyên</h6>
        <h4>Thư viện <em>handouts</em></h4>
        <p>{handouts.length} handouts từ Therapist Guide Appendix A.</p>
      </div>

      <Alert variant="info">
        <p className="mb-1 font-semibold">Bạn là chủ sở hữu thư viện handout</p>
        <p>
          Tải bản PDF/Word mẫu lên ở đây để tham vấn viên tải về in cho bệnh
          nhân. Tham vấn viên không sửa được bản gốc — muốn tuỳ biến thì clone
          vào khoá của họ.
        </p>
      </Alert>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const meta = CATEGORY_META[cat] || CATEGORY_META.foundation
          const Icon = meta.icon
          const count = handouts.filter((h) => h.category === cat).length
          return (
            <Badge key={cat} variant="brand" className="gap-1.5 px-3 py-1.5">
              <Icon className="h-3.5 w-3.5" />
              {meta.label}: {count}
            </Badge>
          )
        })}
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {handouts.map((h) => {
          const meta = CATEGORY_META[h.category] || CATEGORY_META.foundation
          const Icon = h.format === 'interactive' ? ClipboardList : FileText
          return (
            <Card key={h.id} interactive className="group">
              <div className="h-1.5 bg-eduwell" />
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 ${meta.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="line-clamp-2 text-sm font-bold">{h.title}</h3>
                    <p className="mt-1 text-[10px] text-[var(--color-muted)]">
                      {h.source}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <Badge variant="brand" className="text-[10px]">
                        {meta.label}
                      </Badge>
                      <Badge variant="info" className="text-[10px]">
                        {h.format || 'worksheet'}
                      </Badge>
                      <Badge variant="success" className="text-[10px]">
                        {h.estimatedMinutes}p
                      </Badge>
                    </div>
                    {h.curricula?.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {h.curricula.slice(0, 2).map((c) => (
                          <span
                            key={c}
                            className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-700"
                          >
                            📚 {c}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 transition-all duration-200 group-hover:gap-2 hover:text-brand-700"
                >
                  <Download className="h-3.5 w-3.5" /> Tải xuống
                </button>
                <div className="mt-3 border-t pt-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-brand-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Bản in — quản trị viên tải lên
                  </div>
                  <FileUpload
                    scope="handout"
                    scopeId={h.id}
                    label={`Tệp in cho "${h.title}"`}
                    hint="PDF/Word để in phát cho bệnh nhân. Tham vấn viên chỉ tải về."
                    maxSizeMb={20}
                  />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}