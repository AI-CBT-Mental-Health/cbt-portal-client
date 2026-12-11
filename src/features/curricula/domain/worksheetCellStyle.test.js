import { describe, expect, it } from 'vitest'

import {
  CELL_FILL_COLORS,
  CELL_FONT_SIZES,
  CELL_TEXT_COLORS,
  MAX_CELL_FONT_SIZE,
  MIN_CELL_FONT_SIZE,
  cellStyleToCss,
  mergeCellStyle,
  normalizeCellStyle,
  styleHas,
} from './worksheetCellStyle'

/**
 * Định dạng ô worksheet — hợp đồng quan trọng nhất: danh sách thuộc tính
 * **đóng** và màu chỉ `#rrggbb`, vì style đi thẳng vào DOM của bệnh nhân.
 */

describe('worksheetCellStyle — chuẩn hoá', () => {
  it('drops everything that is not an allowed property', () => {
    expect(
      normalizeCellStyle({
        bold: true,
        position: 'absolute',
        backgroundImage: 'url(javascript:alert(1))',
        fontSize: 16,
      }),
    ).toEqual({ bold: true, fontSize: 16 })
  })

  it('returns null when there is nothing left to keep', () => {
    expect(normalizeCellStyle(null)).toBeNull()
    expect(normalizeCellStyle({})).toBeNull()
    expect(normalizeCellStyle({ bold: false, align: 'justify' })).toBeNull()
  })

  it('rejects colors that are not #rrggbb', () => {
    expect(normalizeCellStyle({ color: 'red' })).toBeNull()
    expect(normalizeCellStyle({ background: 'var(--brand)' })).toBeNull()
    expect(normalizeCellStyle({ color: '#ABCDEF' })).toEqual({ color: '#ABCDEF' })
  })

  it('clamps the font size into the supported range', () => {
    expect(normalizeCellStyle({ fontSize: 4 })).toEqual({ fontSize: MIN_CELL_FONT_SIZE })
    expect(normalizeCellStyle({ fontSize: 999 })).toEqual({ fontSize: MAX_CELL_FONT_SIZE })
    expect(normalizeCellStyle({ fontSize: 13.6 })).toEqual({ fontSize: 14 })
  })
})

describe('worksheetCellStyle — hợp nhất patch', () => {
  it('turns a toggle on and off without touching the other properties', () => {
    const bold = mergeCellStyle({ align: 'center' }, { bold: true })
    expect(bold).toEqual({ align: 'center', bold: true })

    const plain = mergeCellStyle(bold, { bold: false })
    expect(plain).toEqual({ align: 'center' })
  })

  it('treats undefined as "leave as is" and an empty value as "clear"', () => {
    const current = { bold: true, color: '#dc2626', align: 'right' }
    expect(mergeCellStyle(current, { bold: undefined })).toEqual(current)
    expect(mergeCellStyle(current, { color: undefined })).toEqual({ bold: true, align: 'right' })
    expect(mergeCellStyle(current, { align: undefined })).toEqual({ bold: true, color: '#dc2626' })
  })

  it('never mutates the style it is given', () => {
    const current = { bold: true }
    mergeCellStyle(current, { italic: true })
    expect(current).toEqual({ bold: true })
  })

  it('offers the toolbar palettes of a closed shape', () => {
    expect(
      CELL_FONT_SIZES.every((size) => size >= MIN_CELL_FONT_SIZE && size <= MAX_CELL_FONT_SIZE),
    ).toBe(true)
    for (const color of [...CELL_TEXT_COLORS, ...CELL_FILL_COLORS]) {
      expect(color).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })
})

describe('worksheetCellStyle — CSS', () => {
  it('maps every property to the matching CSS declaration', () => {
    expect(
      cellStyleToCss({
        bold: true,
        italic: true,
        underline: true,
        strike: true,
        align: 'center',
        fontSize: 18,
        color: '#dc2626',
        background: '#fef08a',
      }),
    ).toEqual({
      fontWeight: 600,
      fontStyle: 'italic',
      textDecoration: 'underline line-through',
      textAlign: 'center',
      fontSize: '18px',
      color: '#dc2626',
      backgroundColor: '#fef08a',
    })
  })

  it('returns an empty object when the cell has no style, so callers can spread it', () => {
    expect(cellStyleToCss(null)).toEqual({})
    expect(cellStyleToCss({})).toEqual({})
  })

  it('reports which booleans are on', () => {
    expect(styleHas({ bold: true }, 'bold')).toBe(true)
    expect(styleHas({ bold: false }, 'bold')).toBe(false)
    expect(styleHas(null, 'bold')).toBe(false)
  })
})
