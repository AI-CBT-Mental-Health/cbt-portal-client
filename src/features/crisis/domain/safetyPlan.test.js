/**
 * @file Tests for safety plan domain logic.
 */

import { describe, it, expect } from 'vitest'

import {
  buildSafetyPlan,
  validateSafetyPlan,
  escalateToEmergency,
  calculateSafetyPlanCompletion,
} from './safetyPlan'

describe('buildSafetyPlan', () => {
  it('creates plan with defaults', () => {
    const plan = buildSafetyPlan({
      clientId: 'c-001',
      warningSigns: ['Suy nghĩ tiêu cực'],
      internalCoping: ['Deep-breathing'],
      socialDistractions: ['Gọi bạn'],
      supportContacts: ['Mẹ: 09xx'],
      professionalContacts: ['111'],
      lethalMeans: ['Khóa thuốc'],
      location: 'Hà Nội',
      emergencyContact: 'Mẹ 09xx',
    })
    expect(plan.clientId).toBe('c-001')
    expect(plan.warningSigns).toHaveLength(1)
    expect(plan.id).toBeTruthy()
  })
})

describe('validateSafetyPlan', () => {
  it('valid for complete plan', () => {
    const plan = buildSafetyPlan({
      clientId: 'c-001',
      warningSigns: ['a'],
      internalCoping: ['b'],
      socialDistractions: ['c'],
      supportContacts: ['d'],
      professionalContacts: ['e'],
      lethalMeans: ['f'],
      location: 'HN',
      emergencyContact: '09xx',
    })
    const result = validateSafetyPlan(plan)
    expect(result.valid).toBe(true)
    expect(result.missingSteps).toEqual([])
  })

  it('invalid when missing steps', () => {
    const plan = buildSafetyPlan({
      clientId: 'c-001',
      warningSigns: ['a'],
      location: 'HN',
      emergencyContact: '09xx',
    })
    const result = validateSafetyPlan(plan)
    expect(result.valid).toBe(false)
    expect(result.missingSteps.length).toBeGreaterThan(0)
  })

  it('invalid when missing location or emergency contact', () => {
    const plan = buildSafetyPlan({
      clientId: 'c-001',
      warningSigns: ['a'],
      internalCoping: ['b'],
      socialDistractions: ['c'],
      supportContacts: ['d'],
      professionalContacts: ['e'],
      lethalMeans: ['f'],
    })
    const result = validateSafetyPlan(plan)
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })
})

describe('escalateToEmergency', () => {
  it('returns hotline + block actions for high severity', () => {
    const actions = escalateToEmergency('high', { location: 'Hà Nội' })
    expect(actions.length).toBeGreaterThan(3)
    expect(actions.some((a) => a.action === 'show-hotline')).toBe(true)
    expect(actions.some((a) => a.action === 'block-platform')).toBe(true)
  })

  it('returns priority matching for medium', () => {
    const actions = escalateToEmergency('medium')
    expect(actions.some((a) => a.action === 'priority-matching')).toBe(true)
  })

  it('returns monitor for low', () => {
    const actions = escalateToEmergency('low')
    expect(actions.some((a) => a.action === 'monitor')).toBe(true)
  })

  it('returns continue for none', () => {
    const actions = escalateToEmergency('none')
    expect(actions.some((a) => a.action === 'continue-normal')).toBe(true)
  })
})

describe('calculateSafetyPlanCompletion', () => {
  it('returns 0 for null plan', () => {
    expect(calculateSafetyPlanCompletion(null)).toBe(0)
  })
  it('returns 100 for complete plan', () => {
    const plan = buildSafetyPlan({
      clientId: 'c',
      warningSigns: ['a'],
      internalCoping: ['b'],
      socialDistractions: ['c'],
      supportContacts: ['d'],
      professionalContacts: ['e'],
      lethalMeans: ['f'],
      location: 'HN',
      emergencyContact: '09xx',
    })
    expect(calculateSafetyPlanCompletion(plan)).toBe(100)
  })
  it('returns partial for incomplete plan', () => {
    const plan = buildSafetyPlan({
      clientId: 'c',
      warningSigns: ['a'],
      internalCoping: ['b'],
      location: 'HN',
      emergencyContact: '09xx',
    })
    expect(calculateSafetyPlanCompletion(plan)).toBeCloseTo(33, 0)
  })
})