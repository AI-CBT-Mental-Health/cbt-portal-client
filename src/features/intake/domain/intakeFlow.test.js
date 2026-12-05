import { describe, expect, it } from 'vitest'

import {
  buildSubmitPayload,
  canProceed,
  createInitialIntake,
  hasImmediateDanger,
  isUrgentRisk,
} from './intakeFlow'

const withPatch = (patch) => ({ ...createInitialIntake(), ...patch })

describe('canProceed — wizard 5P (4 bước)', () => {
  it('bước 1 cần đồng ý', () => {
    expect(canProceed(1, createInitialIntake())).toBe(false)
    expect(canProceed(1, withPatch({ consent: true }))).toBe(true)
  })

  it('bước 2 (câu chuyện) cần narrative đủ 30 ký tự sau trim', () => {
    const short = 'm'.repeat(29)
    const ok = 'm'.repeat(30)
    const base = { safetyAnswer: 'no', ageGroup: 'adult' }
    expect(canProceed(2, withPatch({ ...base, intakeText: short }))).toBe(false)
    expect(canProceed(2, withPatch({ ...base, intakeText: ok }))).toBe(true)
    expect(canProceed(2, withPatch({ ...base, intakeText: `   ${ok}   ` }))).toBe(true)
  })

  it('bước 2 cần narrative không vượt quá 4000 ký tự', () => {
    const base = { safetyAnswer: 'no', ageGroup: 'adult' }
    expect(canProceed(2, withPatch({ ...base, intakeText: 'm'.repeat(4000) }))).toBe(true)
    expect(canProceed(2, withPatch({ ...base, intakeText: 'm'.repeat(4001) }))).toBe(false)
  })

  it('bước 2 cần câu trả lời an toàn và nhóm tuổi', () => {
    const base = { intakeText: 'm'.repeat(40) }
    expect(canProceed(2, withPatch(base))).toBe(false)
    expect(canProceed(2, withPatch({ ...base, safetyAnswer: 'no' }))).toBe(false)
    expect(canProceed(2, withPatch({ ...base, safetyAnswer: 'no', ageGroup: 'adult' }))).toBe(true)
    expect(canProceed(2, withPatch({ ...base, safetyAnswer: 'unsure', ageGroup: 'older' }))).toBe(
      true,
    )
    // Nhóm tuổi ngoài hợp đồng bị từ chối.
    expect(canProceed(2, withPatch({ ...base, safetyAnswer: 'no', ageGroup: 'teen' }))).toBe(false)
  })

  it('bước 3 cần mục tiêu chính, bước 4 cần động lực và thời gian', () => {
    expect(canProceed(3, withPatch({ goals: { broadGoal: ' ', operationalGoals: [] } }))).toBe(
      false,
    )
    expect(canProceed(3, withPatch({ goals: { broadGoal: 'ngủ', operationalGoals: [] } }))).toBe(
      true,
    )

    const base = { motivation: 0, timeCommitment: '', socialSupport: 0 }
    expect(canProceed(4, withPatch({ suitability: { ...base, motivation: 33 } }))).toBe(false)
    expect(
      canProceed(
        4,
        withPatch({ suitability: { ...base, motivation: 33, timeCommitment: 'weekly' } }),
      ),
    ).toBe(true)
  })

  it('bước không tồn tại thì không cho đi tiếp', () => {
    expect(canProceed(5, createInitialIntake())).toBe(false)
    expect(canProceed(0, createInitialIntake())).toBe(false)
  })
})

describe('buildSubmitPayload — contract 5P', () => {
  it('gửi narrative + consent + safetyAnswer + ageGroup, KHÔNG gửi answers/phq9Score', () => {
    const data = withPatch({
      consent: true,
      intakeText: 'Mình mệt mỏi lâu rồi.',
      safetyAnswer: 'no',
      ageGroup: 'adult',
      lifestyle: { sleep: 'good', exercise: '', socialSupport: 'weak' },
      goals: { broadGoal: 'goal', operationalGoals: ['A', 'B'] },
      suitability: { motivation: 66, timeCommitment: 'weekly', socialSupport: 33 },
    })

    const payload = buildSubmitPayload(data)

    expect(payload).toEqual({
      intakeText: 'Mình mệt mỏi lâu rồi.',
      consent: true,
      safetyAnswer: 'no',
      ageGroup: 'adult',
      broadGoal: 'goal',
      operationalGoals: 'A\nB',
      lifestyle:
        'Ngủ: Tốt (7-9 giờ mỗi đêm)\nHỗ trợ xã hội: Yếu, hoặc rất ít (phần lớn thời gian là một mình)',
      suitability: 'Động lực: 3/5\nThời gian: Hằng tuần (45-50 phút mỗi buổi)\nHỗ trợ xã hội: 2/5',
    })
    expect(payload).not.toHaveProperty('answers')
    expect(payload).not.toHaveProperty('phq9Score')
  })

  it('suitability dùng thang 0-5 đúng với giá trị 0-100 của UI', () => {
    const scale = (motivation, socialSupport) =>
      buildSubmitPayload(
        withPatch({
          suitability: { motivation, timeCommitment: 'weekly', socialSupport },
        }),
      ).suitability

    // 0 → 0/5, 33 → 2/5, 66 → 3/5, 100 → 5/5.
    expect(scale(0, 0)).toContain('Động lực: 0/5')
    expect(scale(33, 33)).toContain('Động lực: 2/5')
    expect(scale(66, 66)).toContain('Động lực: 3/5')
    expect(scale(100, 100)).toContain('Động lực: 5/5')
    // Không bao giờ ghi giá trị thô 0-100 vào chuỗi — đó là dữ liệu lâm sàng sai.
    expect(scale(66, 33)).not.toContain('66')
    expect(scale(66, 33)).not.toContain('33')
  })

  it('trim narrative trước khi gửi', () => {
    const data = withPatch({ intakeText: '   xin chào   ' })
    expect(buildSubmitPayload(data).intakeText).toBe('xin chào')
  })

  it('gửi safetyAnswer "unsure" nguyên vẹn', () => {
    const data = withPatch({ safetyAnswer: 'unsure' })
    expect(buildSubmitPayload(data).safetyAnswer).toBe('unsure')
  })

  it('safetyAnswer và ageGroup KHÔNG BAO GIỜ là null — BE dùng z.enum bắt buộc', () => {
    // `z.enum(['no','yes','unsure'])` không nullable: gửi null → HTTP 422.
    const missing = buildSubmitPayload(createInitialIntake())
    expect(missing.safetyAnswer).not.toBeNull()
    expect(missing.safetyAnswer).toBe('no')
    expect(missing.ageGroup).not.toBeNull()
    expect(missing.ageGroup).toBe('adult')
  })

  it('giá trị ngoài hợp đồng bị chặn, không gửi giá trị bịa', () => {
    const bad = buildSubmitPayload(withPatch({ safetyAnswer: 'maybe', ageGroup: 'teen' }))
    expect(bad.safetyAnswer).toBe('no')
    expect(bad.ageGroup).toBe('adult')
  })

  it('lifestyle dùng nhãn tiếng Việt, không lộ token kỹ thuật vào prompt AI', () => {
    const payload = buildSubmitPayload(
      withPatch({ lifestyle: { sleep: 'good', exercise: 'regular', socialSupport: 'weak' } }),
    )
    expect(payload.lifestyle).toContain('Ngủ: Tốt')
    expect(payload.lifestyle).toContain('Vận động: Thường xuyên')
    expect(payload.lifestyle).toContain('Hỗ trợ xã hội: Yếu')
    // Token kỹ thuật (`good`, `weak`) không được lọt vào dữ liệu lâm sàng.
    expect(payload.lifestyle).not.toMatch(/\bgood\b|\bweak\b/)
  })

  it('suitability ghi "Hỗ trợ xã hội: 0/5" khi người dùng chọn "Một mình"', () => {
    // 0 là câu trả lời có thật ("Một mình"), KHÔNG phải "chưa chọn" — ghi
    // "0/5" là dữ liệu đúng. `canProceed` chặn motivation = 0.
    const payload = buildSubmitPayload(
      withPatch({ suitability: { motivation: 66, timeCommitment: 'weekly', socialSupport: 0 } }),
    )
    expect(payload.suitability).toContain('Hỗ trợ xã hội: 0/5')
  })

  it('timeCommitment dùng nhãn tiếng Việt', () => {
    const payload = buildSubmitPayload(
      withPatch({ suitability: { motivation: 66, timeCommitment: 'weekly', socialSupport: 33 } }),
    )
    expect(payload.suitability).toContain('Thời gian: Hằng tuần')
    expect(payload.suitability).not.toContain('weekly')
  })

  it('lifestyle rỗng thì gửi null', () => {
    expect(buildSubmitPayload(createInitialIntake()).lifestyle).toBeNull()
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
