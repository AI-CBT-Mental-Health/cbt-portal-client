/**
 * @file CbtReferencePanel — bộ chọn nội dung lấy từ nguồn CBT (VA MIRECC).
 *
 * ## Vì sao cần
 *
 * Bác sĩ soạn chương trình cần bám nguồn sách gốc. Thay vì gõ lại từng mục
 * tiêu/agenda, họ chọn preset đã trích sẵn từ catalog:
 *
 *   chương trình → buổi → module → (tiêu đề / mục tiêu / agenda)
 *
 * Mỗi preset đều **kèm đường nhập tùy chỉnh** — sách nguồn là điểm xuất
 * phát, không phải ràng buộc.
 *
 * ## Hợp đồng callback
 *
 * `onApply(payload)` — payload có shape:
 * `{ sessionNumber, title?, objectives?, agenda? }`.
 *
 * Chỉ những field có mặt trong payload mới được ghi đè — consumer giữ nguyên
 * phần user đã sửa.
 *
 * ## Vì sao không chặn khi BE lỗi
 *
 * Catalog là dữ liệu tham chiếu, không phải dữ liệu lâm sàng. BE lỗi thì
 * bác sĩ vẫn soạn được chương trình bình thường — chỉ mất phần chọn nhanh.
 */
import { useId, useMemo, useState } from 'react'

import { PresetField } from './preset-field'

import { buildReferencePresets, useCbtReference } from '@/features/curricula/data/useCbtReference'

/**
 * Bộ chọn nguồn CBT + nội dung 1 buổi.
 *
 * @param {object} props
 * @param {function} props.onApply - (payload) => void
 * @param {string} [props.programLabel]
 */
export function CbtReferencePanel({
  onApply,
  onApplyProgram,
  programLabel = 'Chương trình nguồn (VA MIRECC)',
}) {
  const { data: catalog } = useCbtReference()
  const [programId, setProgramId] = useState('')
  const [sessionNumber, setSessionNumber] = useState('')
  const [selectedSourceId, setSelectedSourceId] = useState('provider-guide')
  // Panel có thể render nhiều lần trong 1 trang (1 panel toàn chương trình +
  // 1 panel cho từng buổi) → id phải unique để `<label htmlFor>` trỏ đúng.
  const baseId = useId()

  const presets = useMemo(
    () =>
      buildReferencePresets(catalog, {
        programId,
        sessionNumber,
        sourceId: selectedSourceId,
      }),
    [catalog, programId, sessionNumber, selectedSourceId],
  )

  const program = useMemo(
    () => catalog?.programs?.find((item) => item.id === programId) || null,
    [catalog, programId],
  )
  const sourceId = selectedSourceId

  // Chưa có catalog (BE lỗi / chưa tải xong) → không hiện bộ chọn.
  if (!catalog || catalog.programs.length === 0) return null

  // Mọi payload đều mang theo buổi nguồn đang chọn để consumer biết đích đến.
  const apply = (payload) => {
    onApply?.({
      sessionNumber: Number(sessionNumber) || null,
      ...payload,
    })
  }

  return (
    <div className="space-y-3 rounded-lg border border-dashed border-brand-300 bg-brand-50/40 p-3">
      <p className="text-xs font-semibold text-[var(--color-muted)]">
        Nội dung lấy sẵn từ nguồn CBT (VA MIRECC) — vẫn sửa tay được sau khi chọn.
      </p>

      <div className="space-y-1.5">
        <label htmlFor={`${baseId}-program`} className="text-sm font-medium">
          {programLabel}
        </label>
        <PresetField
          id={`${baseId}-program`}
          value={programId}
          options={presets.programPreset}
          onChange={(next) => {
            setProgramId(next)
            setSessionNumber('')
          }}
        />
      </div>

      {program && onApplyProgram && (
        <button
          type="button"
          className="rounded-md border border-brand-300 px-3 py-2 text-sm font-medium"
          onClick={() => onApplyProgram(program)}
        >
          Áp dụng toàn bộ {program.sessionCount} buổi theo mẫu
        </button>
      )}

      <div className="space-y-1.5">
        <label htmlFor={`${baseId}-session`} className="text-sm font-medium">
          Buổi theo nguồn
        </label>
        <PresetField
          id={`${baseId}-session`}
          value={sessionNumber}
          options={presets.sessionPreset}
          onChange={(next) => {
            setSessionNumber(next)
            const session = (program?.sessions || []).find((item) => String(item.number) === next)
            if (session) {
              apply({
                sessionNumber: session.number,
                title: session.title,
                moduleIds: session.moduleIds || [],
                objectives: session.objectives || [],
                agenda: session.agenda || [],
              })
            }
          }}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${baseId}-source`} className="text-sm font-medium">
          Sách tham chiếu module
        </label>
        <PresetField
          id={`${baseId}-source`}
          value={selectedSourceId}
          allowCustom={false}
          options={(catalog.sources || []).map((source) => ({
            value: source.id,
            label: `${source.title} — ${source.version || ''}`,
          }))}
          onChange={setSelectedSourceId}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${baseId}-module`} className="text-sm font-medium">
          Module sách
        </label>
        <PresetField
          id={`${baseId}-module`}
          value=""
          options={sourceId ? presets.modulePreset : []}
          onChange={(next) => {
            const module = (catalog.modules || []).find(
              (item) => item.id === next && item.sourceId === sourceId,
            )
            if (!module) return
            apply({
              title: module.title,
              objectives: module.objectives || [],
              agenda: module.agenda || [],
            })
          }}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${baseId}-title`} className="text-sm font-medium">
          Tiêu đề theo nguồn
        </label>
        <PresetField
          id={`${baseId}-title`}
          value=""
          options={presets.titlePreset}
          onChange={(next) => apply({ title: next })}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${baseId}-objectives`} className="text-sm font-medium">
          Mục tiêu theo nguồn
        </label>
        <PresetField
          id={`${baseId}-objectives`}
          value=""
          options={presets.objectivesPreset}
          onChange={(next) => apply({ objectives: [next] })}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${baseId}-agenda`} className="text-sm font-medium">
          Agenda theo nguồn
        </label>
        <PresetField
          id={`${baseId}-agenda`}
          value=""
          options={presets.agendaPreset}
          onChange={(next) => apply({ agenda: [next] })}
        />
      </div>
    </div>
  )
}
