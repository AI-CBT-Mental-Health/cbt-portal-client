import {
  BookOpen,
  ClipboardList,
  Download,
  FileText,
  Heart,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

import { Alert, Badge, EditorialHero, EditorialSection, FileUpload } from '@/components/ui'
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
 * @file AdminLibraryPage — editorial redesign (Phase 5B).
 *
 * Admin là chủ sở hữu thư viện handout: nơi DUY NHẤT tài liệu handout
 * (`scope='handout'`) được tải lên. Tham vấn viên chỉ xem/tải; muốn dùng lại
 * thì clone vào khoá của mình.
 *
 * Note: Page này render dạng tile grid (KHÔNG dùng EditorialRow vì mỗi handout
 * là 1 card có FileUpload kèm theo, chiều cao khác nhau).
 */
export function AdminLibraryPage() {
  const { data } = useHandouts()
  const handouts = data?.handouts || []
  const categories = [...new Set(handouts.map((h) => h.category))]

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Tài nguyên"
        title="Thư viện"
        em="handouts"
        description={`${handouts.length} handouts từ Therapist Guide Appendix A.`}
      />

      <EditorialSection eyebrow="Một." title="Lưu ý" animationDelay={120}>
        <Alert variant="info">
          <p className="mb-1 font-semibold">Bạn là chủ sở hữu thư viện handout</p>
          <p>
            Tải bản PDF/Word mẫu lên ở đây để tham vấn viên tải về in cho bệnh
            nhân. Tham vấn viên không sửa được bản gốc — muốn tuỳ biến thì clone
            vào khoá của họ.
          </p>
        </Alert>
      </EditorialSection>

      <EditorialSection eyebrow="Hai." title="Danh mục" animationDelay={220}>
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
      </EditorialSection>

      <EditorialSection
        eyebrow="Ba."
        title="Danh sách handout"
        meta={`${handouts.length} tài liệu`}
        animationDelay={320}
      >
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {handouts.map((h, i) => {
            const meta = CATEGORY_META[h.category] || CATEGORY_META.foundation
            const Icon = h.format === 'interactive' ? ClipboardList : FileText
            return (
              <div
                key={h.id}
                className="ed-rise space-y-3 border border-slate-200 p-5"
                style={{ animationDelay: `${340 + i * 50}ms` }}
              >
                <div className="flex items-start gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      className="line-clamp-2 text-[14px] font-medium text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {h.title}
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-400">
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
                  className="group inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 transition-all hover:text-brand-700"
                >
                  <Download className="h-3.5 w-3.5" /> Tải xuống
                </button>
                <div className="border-t border-slate-200 pt-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-700">
                    <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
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
              </div>
            )
          })}
        </div>
      </EditorialSection>
    </div>
  )
}