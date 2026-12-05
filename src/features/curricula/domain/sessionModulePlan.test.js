import { describe, expect, it } from 'vitest'

import { CBT_REFERENCE_CATALOG } from '../data/cbtReferenceCatalog'

import { updateSessionModules } from './sessionModulePlan'

const moduleById = (id) => CBT_REFERENCE_CATALOG.modules.find((module) => module.id === id)

describe('updateSessionModules', () => {
  it('generates objectives and agenda for multiple modules without duplicate items', () => {
    const result = updateSessionModules({ moduleIds: [], objectives: [], agenda: [] }, [
      'provider-m04',
      'provider-m08',
    ])
    expect(result.moduleIds).toEqual(['provider-m04', 'provider-m08'])
    expect(result.objectives).toEqual([
      ...new Set([
        ...moduleById('provider-m04').objectives,
        ...moduleById('provider-m08').objectives,
      ]),
    ])
    expect(result.agenda.map((item) => item.item)).toEqual([
      ...moduleById('provider-m04').agenda,
      ...moduleById('provider-m08').agenda,
    ])
    expect(result.agenda.every((item) => item.minutes > 0)).toBe(true)
    expect(result.agenda.reduce((sum, item) => sum + item.minutes, 0)).toBe(50)
  })

  it('preserves custom and edited content while removing unchanged suggestions of removed modules', () => {
    const session = {
      moduleIds: ['provider-m04'],
      objectives: [...moduleById('provider-m04').objectives, 'Mục tiêu riêng cho bệnh nhân'],
      agenda: [
        { item: 'Nội dung đã điều chỉnh', minutes: 15 },
        ...moduleById('provider-m04').agenda.map((item) => ({ item, minutes: 0 })),
      ],
    }
    const result = updateSessionModules(session, ['provider-m08'])
    expect(result.objectives).toContain('Mục tiêu riêng cho bệnh nhân')
    expect(result.objectives).not.toContain(moduleById('provider-m04').objectives[0])
    expect(result.agenda).toContainEqual({ item: 'Nội dung đã điều chỉnh', minutes: 15 })
    expect(session.moduleIds).toEqual(['provider-m04'])
  })

  it('retains assigned minutes and supports string agendas in the inline editor', () => {
    const item = moduleById('provider-m08').agenda[0]
    const result = updateSessionModules(
      { moduleIds: ['provider-m08'], agenda: [{ item, minutes: 20 }] },
      ['provider-m08', 'provider-m11'],
    )
    expect(result.agenda.find((entry) => entry.item === item).minutes).toBe(20)
    expect(
      updateSessionModules({ moduleIds: [], agenda: ['Nội dung riêng'] }, ['provider-m08'])
        .agenda[0],
    ).toEqual({ item: 'Nội dung riêng', minutes: 0 })
  })
})
