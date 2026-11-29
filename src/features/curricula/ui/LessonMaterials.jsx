import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { MaterialViewer } from './MaterialViewer'

import { Button } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'

export function LessonMaterials({ lesson, courseId, therapist }) {
  const [selected, setSelected] = useState(0)
  const cache = useQueryClient()
  const endpoint = `/sessions/progress/${encodeURIComponent(courseId)}/${lesson.number}`
  const key = ['material-progress', courseId, lesson.number]
  const progress = useQuery({
    queryKey: key,
    queryFn: () => apiFetch(endpoint),
    enabled: !therapist,
  })
  const save = useMutation({
    mutationFn: (body) => apiFetch(endpoint, { method: 'PUT', body }),
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
  })
  const materials = lesson.materials || []
  const selectedIndex = Math.min(selected, Math.max(0, materials.length - 1))
  const material = materials[selectedIndex]
  const materialId = material && (material.id || material.publicId || material.url)
  const state = progress.data?.materials?.find((row) => row.materialId === materialId)
  return (
    <section className="cbt-surface space-y-4 p-5" aria-label="Học liệu của buổi">
      <h3 className="font-semibold">Học liệu · {materials.length} tài liệu</h3>
      <p className="text-sm text-slate-500">
        Tiến độ học liệu được theo dõi riêng. Tham vấn viên xác nhận hoàn thành buổi điều trị.
      </p>
      {!materials.length ? (
        <p>Chưa có tài liệu đính kèm.</p>
      ) : (
        <>
          <nav className="flex flex-wrap gap-2" aria-label="Chọn học liệu">
            {materials.map((item, index) => (
              <Button
                key={item.id || item.url}
                variant={selected === index ? 'brand' : 'outline'}
                onClick={() => setSelected(index)}
              >
                {index + 1}. {item.name}
                {progress.data?.materials?.some(
                  (p) => p.materialId === (item.id || item.publicId || item.url) && p.viewed,
                )
                  ? ' · Đã xem'
                  : ''}
              </Button>
            ))}
          </nav>
          {material.instructions && (
            <p className="whitespace-pre-wrap rounded-lg bg-brand-50 p-3 text-sm">
              {material.instructions}
            </p>
          )}
          {progress.isLoading ? (
            <p role="status">Đang tải tiến độ học liệu…</p>
          ) : (
            <MaterialViewer
              key={materialId}
              material={material}
              position={state?.position || 0}
              onProgress={
                therapist
                  ? undefined
                  : (position, viewed) => save.mutate({ materialId, position, viewed })
              }
            />
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <Button
              variant="outline"
              disabled={selectedIndex === 0}
              onClick={() => setSelected(selectedIndex - 1)}
            >
              Tài liệu trước
            </Button>
            {!therapist && (
              <Button
                disabled={save.isPending || !!state?.viewed}
                onClick={() =>
                  save.mutate({ materialId, position: state?.position || 0, viewed: true })
                }
              >
                {state?.viewed ? 'Đã xem học liệu' : 'Đánh dấu đã xem'}
              </Button>
            )}
            <Button
              variant="outline"
              disabled={selectedIndex === materials.length - 1}
              onClick={() => setSelected(selectedIndex + 1)}
            >
              Tài liệu tiếp
            </Button>
          </div>
        </>
      )}
      {(save.error || progress.error) && (
        <p role="alert" className="text-rose-700">
          Không lưu hoặc tải được tiến độ học liệu. Vui lòng thử lại.
        </p>
      )}
    </section>
  )
}
