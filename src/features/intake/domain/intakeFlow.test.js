import { describe, expect, it } from 'vitest'

import {
  buildSubmitPayload,
  canSubmit,
  createInitialIntake,
  hasImmediateDanger,
  isUrgentRisk,
} from './intakeFlow'

const withPatch = (patch) => ({ ...createInitialIntake(), ...patch })

const ready = (patch = {}) =>
  withPatch({
    consent: true,
    intakeText: 'm'.repeat(40),
    safetyAnswer: 'no',
    ...patch,
  })

describe('canSubmit — biểu mẫu một bước', () => {
  it('cần đồng ý', () => {
    expect(canSubmit(ready({ consent: false }))).toBe(false)
    expect(canSubmit(ready({ consent: true }))).toBe(true)
  })

  it('cần narrative đủ 30 ký tự sau trim', () => {
    expect(canSubmit(ready({ intakeText: 'm'.repeat(29) }))).toBe(false)
    expect(canSubmit(ready({ intakeText: 'm'.repeat(30) }))).toBe(true)
    expect(canSubmit(ready({ intakeText: `   ${'m'.repeat(30)}   ` }))).toBe(true)
  })

  it('cần narrative không vượt quá 4000 ký tự', () => {
    expect(canSubmit(ready({ intakeText: 'm'.repeat(4000) }))).toBe(true)
    expect(canSubmit(ready({ intakeText: 'm'.repeat(4001) }))).toBe(false)
  })

  it('cần câu trả lời an toàn hợp lệ', () => {
    expect(canSubmit(ready({ safetyAnswer: '' }))).toBe(false)
    expect(canSubmit(ready({ safetyAnswer: 'no' }))).toBe(true)
    expect(canSubmit(ready({ safetyAnswer: 'yes' }))).toBe(true)
    expect(canSubmit(ready({ safetyAnswer: 'unsure' }))).toBe(true)
    expect(canSubmit(ready({ safetyAnswer: 'maybe' }))).toBe(false)
  })
})

describe('buildSubmitPayload — contract 5P', () => {
  it('chỉ gửi intakeText + consent + safetyAnswer, KHÔNG gửi answers/phq9Score', () => {
    const payload = buildSubmitPayload(
      withPatch({
        consent: true,
        intakeText: '  Mình mệt mỏi lâu rồi.  ',
        safetyAnswer: 'unsure',
      }),
    )

    expect(payload).toEqual({
      intakeText: 'Mình mệt mỏi lâu rồi.',
      consent: true,
      safetyAnswer: 'unsure',
    })
    expect(payload).not.toHaveProperty('answers')
    expect(payload).not.toHaveProperty('phq9Score')
    expect(payload).not.toHaveProperty('ageGroup')
  })

  it('trim narrative trước khi gửi', () => {
    expect(buildSubmitPayload(withPatch({ intakeText: '   xin chào   ' })).intakeText).toBe(
      'xin chào',
    )
  })

  it('safetyAnswer KHÔNG BAO GIỜ là null — BE dùng z.enum bắt buộc', () => {
    // `z.enum(['no','yes','unsure'])` không nullable: gửi null → HTTP 422.
    const missing = buildSubmitPayload(createInitialIntake())
    expect(missing.safetyAnswer).toBe('no')
  })

  it('giá trị ngoài hợp đồng bị chặn, không gửi giá trị bịa', () => {
    expect(buildSubmitPayload(withPatch({ safetyAnswer: 'maybe' })).safetyAnswer).toBe('no')
  })

  it('consent chỉ đúng khi người dùng đã đồng ý', () => {
    expect(buildSubmitPayload(createInitialIntake()).consent).toBe(false)
    expect(buildSubmitPayload(withPatch({ consent: 'yes' })).consent).toBe(false)
    expect(buildSubmitPayload(withPatch({ consent: true })).consent).toBe(true)
  })
})

describe('risk helpers — không chặn chăm sóc', () => {
  it('hasImmediateDanger đúng khi nguy hiểm tức thì hoặc safetyAnswer = yes', () => {
    expect(hasImmediateDanger({ immediateDanger: true })).toBe(true)
    expect(hasImmediateDanger({ immediateDanger: false })).toBe(false)
    expect(hasImmediateDanger(null)).toBe(false)
    expect(hasImmediateDanger({ immediateDanger: false }, 'yes')).toBe(true)
    expect(hasImmediateDanger({ immediateDanger: false }, 'no')).toBe(false)
    expect(hasImmediateDanger({ immediateDanger: false }, 'unsure')).toBe(false)
  })

  it('isUrgentRisk bao gồm mức high và nguy hiểm tức thì', () => {
    expect(isUrgentRisk({ riskAssessment: { level: 'high' } })).toBe(true)
    expect(isUrgentRisk({ riskAssessment: { level: 'moderate' } })).toBe(false)
    expect(isUrgentRisk({ riskAssessment: { level: 'low' } })).toBe(false)
    expect(isUrgentRisk({ riskAssessment: { level: 'unknown' } })).toBe(false)
    expect(isUrgentRisk(null)).toBe(false)
    expect(isUrgentRisk({ immediateDanger: true })).toBe(true)
  })
})
