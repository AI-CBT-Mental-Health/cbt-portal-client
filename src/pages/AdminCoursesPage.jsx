import {
  BookOpen,
  Clock,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react'

import {
  Alert,
  Badge,
  Card,
  CardContent,
  FileUpload,
  SectionHeading,
} from '@/components/ui'
import { useCurricula } from '@/features/curricula/data/useCurricula'

/**
 * @file AdminCoursesPage — 3 sample curricula từ PDF.
 *
 * Admin là chủ sở hữu thư viện mẫu: đây là nơi DUY NHẤT tài liệu mẫu
 * (`scope='template'`) được tải lên. Tham vấn viên chỉ xem/tải và clone về
 * khoá của mình (xem `TherapistCoursesPage` + `core/storage/cloneUploads.js`).
 */
export function AdminCoursesPage() {
  const { data } = useCurricula()
  const curricula = data?.curricula || []

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>CMS</h6>
        <h4>Quản lý <em>curriculum</em></h4>
        <p>3 sample treatment outlines từ Provider Guide Appendix B.</p>
      </div>

      <Alert variant="info">
        <p className="mb-1 font-semibold">Bạn là chủ sở hữu thư viện mẫu</p>
        <p>
          Tài liệu tải lên ở đây sẽ hiển thị cho mọi tham vấn viên ở tab{' '}
          <strong>Thư viện mẫu</strong> (chế độ chỉ đọc). Muốn dùng trong phác đồ
          riêng, tham vấn viên clone khoá kèm tài liệu — bản gốc của bạn không bị
          ảnh hưởng.
        </p>
      </Alert>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {curricula.map((c) => (
          <Card key={c.id} interactive className="overflow-hidden">
            <div className="h-1.5 bg-eduwell" />
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <Badge variant="info">{c.shortTitle || c.title}</Badge>
                <Badge variant="success">Published</Badge>
              </div>
              <h3 className="line-clamp-2 text-lg font-bold leading-tight">{c.title}</h3>
              <p className="line-clamp-3 text-sm text-[var(--color-muted)]">{c.summary}</p>

              <div className="flex flex-wrap gap-1.5">
                {c.targetSpecialty?.slice(0, 3).map((s) => (
                  <Badge key={s} variant="brand" className="text-[10px]">
                    {s}
                  </Badge>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 border-t pt-2 text-xs">
                <div className="flex items-center gap-1">
                  <Layers className="h-3 w-3 text-brand-600" />
                  <span>
                    <strong className="text-brand-700">{c.sessionCount}</strong> buổi
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-brand-600" />
                  <span>
                    <strong className="text-brand-700">{c.sessionDurationMin}</strong>p/buổi
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Target className="h-3 w-3 text-brand-600" />
                  <span>
                    Max: <strong className="text-brand-700">{c.maxSeverity}</strong>
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-1 text-[10px] font-bold uppercase text-[var(--color-muted)]">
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

              <div className="text-[10px] italic text-[var(--color-muted)]">📖 {c.source}</div>

              <div className="border-t pt-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-brand-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Tài liệu mẫu — quản trị viên tải lên
                </div>
                <FileUpload
                  scope="template"
                  scopeId={c.id}
                  label={`Slide / tài liệu cho "${c.shortTitle || c.title}"`}
                  hint="Slide deck, handout in, video minh hoạ. Tham vấn viên chỉ xem & clone."
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}