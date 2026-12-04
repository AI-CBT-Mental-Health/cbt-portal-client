import { describe, expect, it } from 'vitest'
import { relatedWorksheetIds } from './relatedWorksheets'

const catalog = {
  programs: [
    {
      id: 'brief-cbt-anxiety',
      modules: ['provider-m16'],
      sessions: [{ number: 2, moduleId: 'provider-m16' }],
    },
  ],
  modules: [{ id: 'provider-m16', worksheetIds: ['ws-deep-breathing', 'ws-tensing-instructions'] }],
}

describe('related worksheet references', () => {
  it('resolves a cloned system program using its stable template id', () => {
    expect(relatedWorksheetIds(catalog, { templateId: 'tpl-brief-cbt-anxiety' }, 2)).toEqual([
      'deep-breathing',
      'tensing-pmr',
    ])
  })
  it('does not infer a clinical program from its editable title', () => {
    expect(relatedWorksheetIds(catalog, { title: 'Brief CBT — Lo âu' }, 2)).toEqual([])
  })
  it('does not suggest a different session when the session is unknown', () => {
    expect(relatedWorksheetIds(catalog, { id: 'tpl-brief-cbt-anxiety' }, 9)).toEqual([])
  })
})
