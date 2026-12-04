/**
 * @file CBT reference data layer — đọc catalog nguồn từ BE và dựng preset.
 *
 * ## Hợp đồng với BE
 *
 * `GET /curricula/cbt-reference` trả:
 * `{ version, sources, modules, programs, worksheets }`.
 *
 * Backend giữ catalog trong bộ nhớ và đóng băng object (`Object.freeze`), nên
 * FE không cần cache riêng — React Query cache là đủ.
 *
 * ## Vì sao cần `normalizeCbtReference`
 *
 * BE có thể trả response thiếu mảng (cache cũ, backend deploy dở, response bị
 * cắt ngắn). Component không được phép crash vì thiếu `programs` → mọi mảng
 * đều ép về `[]`, mọi chuỗi đều ép về `''`.
 *
 * ## Vì sao cần `buildReferencePresets`
 *
 * Bác sĩ soạn chương trình cần bám theo sách gốc (VA MIRECC). Preset cho
 * phép chọn nhanh nội dung đã trích sẵn — nhưng **luôn** phải còn đường nhập
 * tự do (`PresetField` có lựa chọn "Khác — nhập tùy chỉnh").
 */
import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'

const RESOURCE = 'curricula/cbt-reference'

/**
 * Chuẩn hoá response của BE về shape dùng được.
 *
 * Không mutate input — trả về object/mảng mới.
 *
 * @param {unknown} raw
 * @returns {{
 *   version: string,
 *   sources: object[],
 *   modules: object[],
 *   programs: object[],
 *   worksheets: object[],
 * }}
 */
export function normalizeCbtReference(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const programs = Array.isArray(source.programs) ? source.programs : []
  return {
    version: typeof source.version === 'string' ? source.version : '',
    sources: Array.isArray(source.sources) ? source.sources : [],
    modules: Array.isArray(source.modules) ? source.modules : [],
    programs: programs.map(normalizeProgram),
    worksheets: Array.isArray(source.worksheets) ? source.worksheets : [],
  }
}

/**
 * Chuẩn hoá 1 chương trình — buổi luôn có `objectives`/`agenda` là mảng.
 *
 * @param {object} program
 * @returns {object}
 */
function normalizeProgram(program) {
  const sessions = Array.isArray(program?.sessions) ? program.sessions : []
  return {
    ...program,
    sessions: sessions.map((session) => ({
      ...session,
      objectives: Array.isArray(session?.objectives) ? session.objectives : [],
      agenda: Array.isArray(session?.agenda) ? session.agenda : [],
    })),
  }
}

/**
 * Tìm chương trình nguồn theo ID.
 *
 * @param {object} catalog - đã qua `normalizeCbtReference`
 * @param {string} [programId]
 * @returns {object|null}
 */
export function findReferenceProgram(catalog, programId) {
  if (!programId) return null
  const programs = catalog?.programs || []
  return programs.find((program) => program?.id === programId) ?? null
}

/**
 * Tìm một buổi trong chương trình nguồn.
 *
 * @param {object} catalog - đã qua `normalizeCbtReference`
 * @param {string} [programId]
 * @param {number} [sessionNumber]
 * @returns {object|null}
 */
export function findReferenceSession(catalog, programId, sessionNumber) {
  const program = findReferenceProgram(catalog, programId)
  if (!program) return null
  const sessions = Array.isArray(program.sessions) ? program.sessions : []
  return sessions.find((session) => session?.number === sessionNumber) ?? null
}

/**
 * Nhãn module kèm trang in — bác sĩ cần tra lại sách.
 *
 * @param {object} module
 * @returns {string}
 */
function moduleLabel(module) {
  const page = module?.printedPage
  return page ? `${module.title} (tr. ${page})` : String(module?.title || '')
}

/**
 * Dựng nhóm preset cho `PresetField`.
 *
 * Mỗi option có shape `{ value, label }`. `value` là nội dung sẽ điền vào
 * form; `label` là nhãn hiển thị (kèm trang in cho module).
 *
 * @param {object} catalog - đã qua `normalizeCbtReference`
 * @param {{sourceId?: string, programId?: string, sessionNumber?: number}} [selection]
 * @returns {{
 *   programPreset: {value: string, label: string}[],
 *   sessionPreset: {value: string, label: string}[],
 *   modulePreset: {value: string, label: string}[],
 *   titlePreset: {value: string, label: string}[],
 *   objectivesPreset: {value: string, label: string}[],
 *   agendaPreset: {value: string, label: string}[],
 * }}
 */
export function buildReferencePresets(catalog, selection = {}) {
  const { sourceId, programId, sessionNumber } = selection || {}

  const programPreset = (catalog?.programs || []).map((program) => ({
    value: program?.id || '',
    label: program?.title || '',
  }))

  const program = findReferenceProgram(catalog, programId)
  const sessionPreset = program
    ? (program.sessions || []).map((session) => ({
        value: String(session?.number ?? ''),
        label: session?.title || '',
      }))
    : []

  const modulePreset = sourceId
    ? (catalog?.modules || [])
        .filter((module) => module?.sourceId === sourceId)
        .map((module) => ({
          value: module?.title || '',
          label: moduleLabel(module),
        }))
    : []

  const session = findReferenceSession(catalog, programId, sessionNumber)
  const objectives = session ? session.objectives || [] : []
  const agenda = session ? session.agenda || [] : []

  return {
    programPreset,
    sessionPreset,
    modulePreset,
    titlePreset: session?.title ? [{ value: session.title, label: session.title }] : [],
    objectivesPreset: objectives.map((objective) => ({
      value: objective,
      label: objective,
    })),
    agendaPreset: agenda.map((item) => ({
      value: item,
      label: item,
    })),
  }
}

/**
 * Hook đọc catalog CBT nguồn.
 *
 * Catalog là dữ liệu tĩnh theo version → cache lâu (1 giờ).
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<object>}
 */
export function useCbtReference() {
  const query = useQuery({
    queryKey: [RESOURCE],
    queryFn: async () => normalizeCbtReference(await apiFetch(RESOURCE)),
    staleTime: 60 * 60 * 1000,
  })
  return {
    ...query,
    data: normalizeCbtReference(query.data),
  }
}
