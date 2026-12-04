/**
 * @file Tests for CBT reference data layer — chuẩn hoá catalog từ BE.
 *
 * ## Bối cảnh
 *
 * BE trả `GET /curricula/cbt-reference` với shape:
 * `{ version, sources, modules, programs, worksheets }`.
 *
 * FE cần:
 *  - `normalizeCbtReference` — chuẩn hoá response về shape dùng được (defensive:
 *    BE có thể trả thiếu mảng, hoặc từ cache cũ).
 *  - `buildReferencePresets` — dựng danh sách preset cho `PresetField`:
 *    program / session / module / title / objectives / agenda.
 */
import { describe, expect, it } from 'vitest'

import {
  buildReferencePresets,
  findReferenceProgram,
  findReferenceSession,
  normalizeCbtReference,
} from './useCbtReference'

const rawCatalog = {
  version: '1.0.0',
  sources: [
    {
      id: 'provider-guide',
      title: "A Provider's Guide to Brief Cognitive Behavioral Therapy",
      version: '2021',
      printedPageCount: 164,
      pdfPageCount: 164,
    },
  ],
  modules: [
    {
      id: 'provider-m13',
      sourceId: 'provider-guide',
      number: 13,
      title: 'Behavioral Activation',
      printedPage: 100,
      pdfPage: 100,
      objectives: ['Nhận diện hành vi tránh né'],
      agenda: ['Kiểm tra tâm trạng'],
      worksheetIds: ['ws-activities-checklist'],
    },
  ],
  programs: [
    {
      id: 'brief-cbt-anxiety',
      title: 'Brief CBT — Lo âu',
      sourceId: 'provider-guide',
      sourceRef: 'Provider Guide Appendix B — Sample Outline #2',
      sessionCount: 8,
      sessionDurationMin: null,
      modules: ['provider-m13'],
      sessions: [
        {
          number: 1,
          title: 'Buổi 1 — Giới thiệu',
          objectives: ['Thiết lập quan hệ trị liệu'],
          agenda: ['Chào hỏi'],
          moduleId: null,
        },
        {
          number: 2,
          title: 'Buổi 2 — Thư giãn cơ tiến trình',
          objectives: ['Progressive muscle relaxation'],
          agenda: ['Thực hành PMR'],
          moduleId: 'provider-m13',
        },
      ],
    },
  ],
  worksheets: [
    {
      id: 'ws-activities-checklist',
      title: 'Activities Checklist',
      sourceId: 'provider-guide',
      printedPage: 150,
      pdfPage: 150,
    },
  ],
}

describe('normalizeCbtReference — defensive shape', () => {
  it('trả về object rỗng khi input null/undefined', () => {
    const result = normalizeCbtReference(null)
    expect(result.version).toBe('')
    expect(result.sources).toEqual([])
    expect(result.modules).toEqual([])
    expect(result.programs).toEqual([])
    expect(result.worksheets).toEqual([])
  })

  it('thiếu mảng → mảng rỗng', () => {
    const result = normalizeCbtReference({ version: '1.0.0' })
    expect(result.sources).toEqual([])
    expect(result.modules).toEqual([])
    expect(result.programs).toEqual([])
    expect(result.worksheets).toEqual([])
  })

  it('giữ nguyên version + mảng khi BE trả đúng', () => {
    const result = normalizeCbtReference(rawCatalog)
    expect(result.version).toBe('1.0.0')
    expect(result.sources).toHaveLength(1)
    expect(result.modules).toHaveLength(1)
    expect(result.programs).toHaveLength(1)
    expect(result.worksheets).toHaveLength(1)
  })

  it('session objectives/agenda thiếu → mảng rỗng', () => {
    const result = normalizeCbtReference({
      ...rawCatalog,
      programs: [{ ...rawCatalog.programs[0], sessions: [{ number: 1, title: 'B1' }] }],
    })
    expect(result.programs[0].sessions[0].objectives).toEqual([])
    expect(result.programs[0].sessions[0].agenda).toEqual([])
  })

  it('program không có sessions → sessions là mảng rỗng', () => {
    const result = normalizeCbtReference({
      ...rawCatalog,
      programs: [{ id: 'p', title: 'P', sourceId: 's', sourceRef: 'r', sessionCount: 0 }],
    })
    expect(result.programs[0].sessions).toEqual([])
  })

  it('không mutate input', () => {
    const input = { ...rawCatalog }
    normalizeCbtReference(input)
    expect(input).toEqual(rawCatalog)
  })
})

describe('findReferenceProgram / findReferenceSession', () => {
  it('tìm program theo id', () => {
    const catalog = normalizeCbtReference(rawCatalog)
    expect(findReferenceProgram(catalog, 'brief-cbt-anxiety')?.title).toBe('Brief CBT — Lo âu')
    expect(findReferenceProgram(catalog, 'khong-ton-tai')).toBeNull()
  })

  it('tìm session theo program + số buổi', () => {
    const catalog = normalizeCbtReference(rawCatalog)
    expect(findReferenceSession(catalog, 'brief-cbt-anxiety', 2)?.title).toContain('Thư giãn')
    expect(findReferenceSession(catalog, 'brief-cbt-anxiety', 99)).toBeNull()
    expect(findReferenceSession(catalog, 'khong-ton-tai', 1)).toBeNull()
  })
})

describe('buildReferencePresets — preset cho PresetField', () => {
  const catalog = normalizeCbtReference(rawCatalog)

  it('programPreset liệt kê chương trình nguồn', () => {
    const presets = buildReferencePresets(catalog)
    expect(presets.programPreset.length).toBeGreaterThan(0)
    expect(presets.programPreset[0]).toHaveProperty('value')
    expect(presets.programPreset[0]).toHaveProperty('label')
  })

  it('sessionPreset theo program đã chọn — rỗng khi chưa chọn program', () => {
    const presets = buildReferencePresets(catalog)
    expect(presets.sessionPreset).toEqual([])
    const withProgram = buildReferencePresets(catalog, { programId: 'brief-cbt-anxiety' })
    expect(withProgram.sessionPreset).toHaveLength(2)
  })

  it('modulePreset liệt kê module của nguồn đã chọn, có nhãn kèm trang in', () => {
    const presets = buildReferencePresets(catalog, { sourceId: 'provider-guide' })
    expect(presets.modulePreset).toHaveLength(1)
    expect(presets.modulePreset[0].label).toContain('Behavioral Activation')
    expect(presets.modulePreset[0].label).toContain('100')
    expect(presets.modulePreset[0].value).toBe('provider-m13')
  })

  it('title/objectives/agenda preset lấy từ session đã chọn', () => {
    const presets = buildReferencePresets(catalog, {
      programId: 'brief-cbt-anxiety',
      sessionNumber: 2,
    })
    expect(presets.titlePreset).toHaveLength(1)
    expect(presets.titlePreset[0].value).toContain('Thư giãn')
    expect(presets.objectivesPreset).toHaveLength(1)
    expect(presets.objectivesPreset[0].value).toContain('relaxation')
    expect(presets.agendaPreset).toHaveLength(1)
    expect(presets.agendaPreset[0].value).toContain('PMR')
  })

  it('preset rỗng khi chọn session không tồn tại', () => {
    const presets = buildReferencePresets(catalog, {
      programId: 'brief-cbt-anxiety',
      sessionNumber: 99,
    })
    expect(presets.titlePreset).toEqual([])
    expect(presets.objectivesPreset).toEqual([])
    expect(presets.agendaPreset).toEqual([])
  })

  it('modulePreset rỗng khi chưa chọn nguồn', () => {
    expect(buildReferencePresets(catalog).modulePreset).toEqual([])
  })

  it('preset luôn có shape {value,label} cho UI', () => {
    const presets = buildReferencePresets(catalog, {
      sourceId: 'provider-guide',
      programId: 'brief-cbt-anxiety',
      sessionNumber: 2,
    })
    for (const group of [
      presets.programPreset,
      presets.sessionPreset,
      presets.modulePreset,
      presets.titlePreset,
      presets.objectivesPreset,
      presets.agendaPreset,
    ]) {
      for (const option of group) {
        expect(typeof option.value).toBe('string')
        expect(typeof option.label).toBe('string')
      }
    }
  })
})
