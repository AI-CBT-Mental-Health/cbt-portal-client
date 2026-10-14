import {
  BookOpen,
  Clock,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react'

import {
  Alert,
  Badge,
  EditorialHero,
  EditorialSection,
  FileUpload,
} from '@/components/ui'
import { useCurricula } from '@/features/curricula/data/useCurricula'

/**
 * @file AdminCoursesPage — editorial redesign (Phase 5B).
 *
 * Admin là chủ sở hữu thư viện mẫu: đây là nơi DUY NHẤT tài liệu mẫu
 * (`scope='template'`) được tải lên. Tham vấn viên chỉ xem/tải và clone về
 * khoá của mình (xem `TherapistCoursesPage` + `core/storage/cloneUploads.js`).
 *
 * Lưu ý: Page này là "library of templates" — render dạng EditorialSection +
 * tile grid (KHÔNG dùng EditorialRow vì mỗi curriculum là 1 card có chiều cao
 * khác nhau, FileUpload kèm theo). Đã bỏ Card interactive + h-1.5 bg-eduwell
 * gradient bar — editorial restraint dùng border + space-y.
 */
export function AdminCoursesPage() {
  const { data } = useCurricula()
  const curricula = data?.curricula || []

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="CMS"
        title="Quản lý"
        em="curriculum"
        description="3 sample treatment outlines từ Provider Guide Appendix B."
      />

      <EditorialSection eyebrow="Một." title="Lưu ý dành cho chủ sở hữu" animationDelay={120}>
        <Alert variant="info">
          <p className="mb-1 font-semibold">Bạn là chủ sở hữu thư viện mẫu</p>
          <p>
            Tài liệu tải lên ở đây sẽ hiển thị cho mọi tham vấn viên ở tab{' '}
            <strong>Thư viện mẫu</strong> (chế độ chỉ đọc). Muốn dùng trong phác đồ
            riêng, tham vấn viên clone khoá kèm tài liệu — bản gốc của bạn không bị
            ảnh hưởng.
          </p>
        </Alert>
      </EditorialSection>

      <EditorialSection
        eyebrow="Hai."
        title="Curriculum mẫu"
        meta={`${curricula.length} bộ`}
        animationDelay={220}
      >
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {curricula.map((c, i) => (
            <div
              key={c.id}
              className="ed-rise space-y-3 border border-slate-200 p-5"
              style={{ animationDelay: `${240 + i * 60}ms` }}
            >
              <div className="flex items-center justify-between">
                <Badge variant="info">{c.shortTitle || c.title}</Badge>
                <Badge variant="success">Published</Badge>
              </div>

              <div
                className="line-clamp-2 text-[18px] font-medium leading-tight text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {c.title}
              </div>
              <p className="line-clamp-3 text-[13px] leading-relaxed text-slate-500">
                {c.summary}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {c.targetSpecialty?.slice(0, 3).map((s) => (
                  <Badge key={s} variant="brand" className="text-[10px]">
                    {s}
                  </Badge>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-2 text-[11px]">
                <div className="flex items-center gap-1">
                  <Layers className="h-3 w-3 text-slate-400" />
                  <span>
                    <strong className="text-slate-900">{c.sessionCount}</strong> buổi
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-slate-400" />
                  <span>
                    <strong className="text-slate-900">{c.sessionDurationMin}</strong>p/buổi
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Target className="h-3 w-3 text-slate-400" />
                  <span>
                    Max: <strong className="text-slate-900">{c.maxSeverity}</strong>
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Techniques
                </p>
                <div className="flex flex-wrap gap-1">
                  {c.techniques?.slice(0, 3).map((t) => (
                    <Badge key={t} variant="info" className="text-[10px]">
                      <Sparkles className="mr-1 inline h-3 w-3" />
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1 text-[10px] italic text-slate-400">
                <BookOpen className="h-3 w-3" />
                {c.source}
              </div>

              <div className="border-t border-slate-200 pt-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-700">
                  <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                  Tài liệu mẫu — quản trị viên tải lên
                </div>
                <FileUpload
                  scope="template"
                  scopeId={c.id}
                  label={`Slide / tài liệu cho "${c.shortTitle || c.title}"`}
                  hint="Slide deck, handout in, video minh hoạ. Tham vấn viên chỉ xem & clone."
                />
              </div>
            </div>
          ))}
        </div>
      </EditorialSection>
    </div>
  )
}