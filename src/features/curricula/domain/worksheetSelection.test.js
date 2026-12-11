import { describe, expect, it } from 'vitest'

import {
  describeRect,
  rectCellCount,
  rectContains,
  selectionCells,
  selectionRect,
  selectionToRect,
} from './worksheetSelection'

/**
 * Hình học của vùng chọn nhiều ô — phần dễ sai nhất là chọn **ngược** (kéo lên
 * hoặc sang trái) và vùng chọn trỏ ra ngoài bảng sau khi xoá cột/dòng.
 */

const TABLE = {
  columns: [{ id: 'c1' }, { id: 'c2' }, { id: 'c3' }],
  rows: [{ id: 'r1' }, { id: 'r2' }],
}

const point = (rowIndex, columnIndex) => ({ rowIndex, columnIndex })

describe('worksheetSelection — hình chữ nhật', () => {
  it('normalises a rectangle dragged upwards and to the left', () => {
    const rect = selectionRect(point(1, 2), point(0, 1))
    expect(rect).toEqual({ rowStart: 0, rowEnd: 1, columnStart: 1, columnEnd: 2 })
  })

  it('counts the cells of a range, and 1 for a single cell', () => {
    expect(rectCellCount({ rowStart: 0, rowEnd: 1, columnStart: 0, columnEnd: 2 })).toBe(6)
    expect(rectCellCount({ rowStart: 1, rowEnd: 1, columnStart: 1, columnEnd: 1 })).toBe(1)
    expect(rectCellCount(null)).toBe(0)
  })

  it('knows whether a cell is inside the range', () => {
    const rect = { rowStart: 0, rowEnd: 0, columnStart: 1, columnEnd: 2 }
    expect(rectContains(rect, point(0, 1))).toBe(true)
    expect(rectContains(rect, point(0, 2))).toBe(true)
    expect(rectContains(rect, point(1, 1))).toBe(false)
    expect(rectContains(rect, point(0, 0))).toBe(false)
    expect(rectContains(null, point(0, 0))).toBe(false)
  })

  it('builds the rectangle from a selection', () => {
    expect(selectionToRect({ anchor: point(0, 0), focus: point(1, 1) })).toEqual({
      rowStart: 0,
      rowEnd: 1,
      columnStart: 0,
      columnEnd: 1,
    })
    expect(selectionToRect(null)).toBeNull()
  })
})

describe('worksheetSelection — danh sách ô', () => {
  it('lists every cell of the range, row by row', () => {
    const cells = selectionCells({ anchor: point(0, 1), focus: point(1, 2) }, TABLE)
    expect(cells.map((cell) => [cell.rowId, cell.columnIndex])).toEqual([
      ['r1', 1],
      ['r1', 2],
      ['r2', 1],
      ['r2', 2],
    ])
  })

  it('skips columns that no longer exist after a column was removed', () => {
    const cells = selectionCells({ anchor: point(0, 1), focus: point(0, 5) }, TABLE)
    expect(cells.map((cell) => cell.columnIndex)).toEqual([1, 2])
  })

  it('skips rows that no longer exist after a row was removed', () => {
    const cells = selectionCells({ anchor: point(0, 0), focus: point(4, 0) }, TABLE)
    expect(cells.map((cell) => cell.rowId)).toEqual(['r1', 'r2'])
  })
})

describe('worksheetSelection — mô tả cho nhãn truy cập', () => {
  const labels = ['Tình huống', 'Suy nghĩ tự động', 'Cảm xúc']

  it('describes a single cell like before', () => {
    expect(describeRect({ rowStart: 1, rowEnd: 1, columnStart: 1, columnEnd: 1 }, labels)).toBe(
      'Suy nghĩ tự động, dòng 2',
    )
  })

  it('describes a multi-cell range with the number of cells', () => {
    expect(describeRect({ rowStart: 0, rowEnd: 0, columnStart: 0, columnEnd: 2 }, labels)).toBe(
      '3 ô (Tình huống–Cảm xúc, dòng 1)',
    )
    expect(describeRect({ rowStart: 0, rowEnd: 1, columnStart: 0, columnEnd: 2 }, labels)).toBe(
      '6 ô (Tình huống–Cảm xúc, dòng 1–2)',
    )
  })
})
