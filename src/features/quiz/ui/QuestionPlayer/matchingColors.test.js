/**
 * @file matchingColors.test.js — unit tests cho palette màu cặp.
 * Target coverage: ≥ 80% of features/quiz/ui/QuestionPlayer/matchingColors.js
 */

import { describe, expect, it } from 'vitest'

import { PAIR_COLORS, colorForPair } from './matchingColors'

describe('colorForPair', () => {
  it('trả về màu hợp lệ cho index trong palette', () => {
    const color = colorForPair(0)
    expect(color).toEqual(PAIR_COLORS[0])
    expect(color.stroke).toMatch(/^#/)
    expect(color.fill).toMatch(/^#/)
    expect(color.text).toMatch(/^#/)
  })

  it('quay vòng khi index vượt quá độ dài palette', () => {
    const len = PAIR_COLORS.length
    expect(colorForPair(len)).toEqual(PAIR_COLORS[0])
    expect(colorForPair(len + 1)).toEqual(PAIR_COLORS[1])
  })

  it('mỗi cặp trong 8 cặp đầu có màu KHÁC NHAU (nhận diện bằng mắt)', () => {
    const strokes = PAIR_COLORS.map((c) => c.stroke)
    expect(new Set(strokes).size).toBe(strokes.length)
  })

  it('mọi màu trong palette đều là hex hợp lệ', () => {
    for (const c of PAIR_COLORS) {
      for (const key of ['stroke', 'fill', 'text']) {
        expect(c[key]).toMatch(/^#[0-9a-fA-F]{6}$/)
      }
    }
  })

  it('index âm quay vòng về cuối palette, không trả undefined', () => {
    const len = PAIR_COLORS.length
    expect(colorForPair(-1)).toEqual(PAIR_COLORS[len - 1])
    expect(colorForPair(-len)).toEqual(PAIR_COLORS[0])
  })

  it('index thập phân và NaN không làm hỏng palette', () => {
    expect(colorForPair(2.9)).toEqual(PAIR_COLORS[2])
    expect(colorForPair(NaN)).toEqual(PAIR_COLORS[0])
  })
})
