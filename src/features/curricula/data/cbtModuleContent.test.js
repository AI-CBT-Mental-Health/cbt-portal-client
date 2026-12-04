import { describe, expect, it } from 'vitest'

import { CBT_MODULE_CONTENT } from './cbtModuleText'

const MODULE_KEYS = Array.from(
  { length: 18 },
  (_, index) => `provider-m${String(index + 1).padStart(2, '0')}`,
)

describe('static CBT module content', () => {
  it('exposes exactly the eighteen provider modules', () => {
    expect(Object.keys(CBT_MODULE_CONTENT)).toEqual(MODULE_KEYS)
  })

  it('stores each module as a single content string', () => {
    for (const key of MODULE_KEYS) {
      const entry = CBT_MODULE_CONTENT[key]
      expect(Object.keys(entry)).toEqual(['content'])
      expect(typeof entry.content).toBe('string')
      expect(entry.content.length).toBeGreaterThan(1500)
    }
  })

  it('keeps each chapter heading while hiding book page citations', () => {
    for (const [index, key] of MODULE_KEYS.entries()) {
      const { content } = CBT_MODULE_CONTENT[key]
      expect(content).toMatch(new RegExp(`^## MODULE ${index + 1}:`))
      expect(content).not.toMatch(/tr\.\s*\d+/)
    }
  })

  it('excludes the global reference list and appendices that follow module eighteen', () => {
    for (const key of MODULE_KEYS) {
      const { content } = CBT_MODULE_CONTENT[key]
      expect(content).not.toContain('# TÀI LIỆU THAM KHẢO *(tr. 138')
      expect(content).not.toContain('# PHỤ LỤC')
    }
  })

  it('does not bleed one chapter heading into another', () => {
    for (const [index, key] of MODULE_KEYS.entries()) {
      const { content } = CBT_MODULE_CONTENT[key]
      const headings = content.match(/^## MODULE \d+:/gm) ?? []
      expect(headings).toHaveLength(1)
      expect(headings[0]).toBe(`## MODULE ${index + 1}:`)
    }
  })

  it('joins paragraph continuations split by a printed page boundary', () => {
    expect(CBT_MODULE_CONTENT['provider-m03'].content).toContain(
      'sự chuyển đổi này dường như diễn ra liền mạch.',
    )
  })

  it('keeps the source table rows aligned so no clinical content is discarded', () => {
    for (const key of MODULE_KEYS) {
      let columns = null
      for (const line of CBT_MODULE_CONTENT[key].content.split(/\r?\n/)) {
        if (!line.startsWith('|')) {
          columns = null
          continue
        }
        const count = line.split(/(?<!\\)\|/).length - 2
        columns ??= count
        expect(count, `${key}: ${line}`).toBe(columns)
      }
    }
  })

  it('preserves textbook tables and diagrams without page markers', () => {
    expect(CBT_MODULE_CONTENT['provider-m01'].content).toContain('| Phiên 1 |')
    expect(CBT_MODULE_CONTENT['provider-m03'].content).toContain('```')
    expect(CBT_MODULE_CONTENT['provider-m11'].content).toContain('|')
    expect(CBT_MODULE_CONTENT['provider-m14'].content).not.toContain('*(tr.')
  })
})
