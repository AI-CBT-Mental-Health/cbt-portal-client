import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import { withoutBookPages } from '../domain/bookDisplay'
import { cellFieldId, cellStyleAt, cellText } from '../domain/worksheetCell'
import { cellStyleToCss } from '../domain/worksheetCellStyle'
import {
  describeRect,
  rectContains,
  selectionCells,
  selectionRect,
} from '../domain/worksheetSelection'
import { MAX_TABLE_COLUMNS, MAX_TABLE_ROWS } from '../domain/worksheetStructure'

import { CellFormatToolbar } from './CellFormatToolbar'
import { TableResizeHandle } from './TableResizeHandle'
import { CellContentEditor, CellInput } from './WorksheetCellControl'

import { Button, Input } from '@/components/ui'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

/** Ô sửa nhãn cột/dòng — gọn, không viền, nằm ngay trong ô tiêu đề của bảng. */
const STRUCTURE_INPUT_CLASS =
  'h-8 min-w-24 border-0 bg-transparent px-1.5 text-xs font-semibold text-slate-700 shadow-none hover:bg-white/70 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600'

/** Vùng chọn tô nền nhạt — màu nhận diện của app, không dùng xanh của Excel. */
const SELECTED_CELL_CLASS = 'bg-brand-50/80'

/** Bề rộng mặc định của cột khi bảng đã chuyển sang bố cục cố định. */
const DEFAULT_COLUMN_WIDTH = 160

/** Ô đang gõ chữ — không cướp phím Delete của nó. */
function isTextEntry(element) {
  const tag = element?.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element?.isContentEditable
}

/**
 * @file Một bảng worksheet — lưới tương tác kiểu bảng tính.
 *
 * Bảng tự lo phần "bảng tính" và chỉ gọi handler của cha khi cần đổi dữ liệu:
 *
 *  - **Chọn nhiều ô**: bấm rồi kéo qua các ô, Shift+bấm để mở rộng vùng từ ô
 *    neo, bấm tiêu đề cột/dòng để chọn cả cột/cả dòng. Vùng chọn luôn là hình
 *    chữ nhật như Excel, kể cả khi kéo ngược lên hay sang trái.
 *  - **Sửa hàng loạt**: thanh định dạng áp cho mọi ô trong vùng; Delete xoá
 *    nội dung, nút "Xoá định dạng" trả vùng về chữ thường.
 *  - **Kéo giãn**: tay nắm ở mép phải tiêu đề cột và mép dưới ô đầu dòng đặt
 *    bề rộng cột / chiều cao dòng cố định.
 *  - **Di chuyển ô**: tay nắm ở góc dưới–phải vùng chọn, kéo sang ô khác để
 *    đè nội dung + định dạng sang đó; giữ Alt/Ctrl để sao chép.
 *
 * Bảng **không** giữ bản sao dữ liệu: mọi thay đổi đi qua `structure`, cha
 * quyết định lưu snapshot.
 */
export function WorksheetTable({
  table,
  snapshot,
  fieldById,
  answers,
  onChange,
  inputsLocked,
  editable,
  cellEditable,
  structure,
  tableLabel,
}) {
  const columns = table.columns
  // Bảng không có dòng: vẫn phải có ô nhập cho từng cột, nếu không field
  // biến mất khỏi form (backend cho phép `rows: []`).
  const rows = table.rows.length
    ? table.rows
    : [{ id: 'response', label: '', cells: columns.map((column) => column.id) }]
  // Nhãn nằm ở cột đầu (bảng thời gian, bảng bước của sách) → in thẳng nhãn
  // vào ô đầu; ngược lại nhãn là một cột riêng bên trái.
  const inlineRowLabels = table.rows.length > 0 && table.rows.every((row) => row.cells?.[0] == null)
  const labelledRows = !inlineRowLabels && rows.some((row) => Boolean(row.label))
  const hasHeader = labelledRows || columns.some((column) => column.label) || editable
  const columnLabels = columns.map((column, index) => column.label || `Cột ${index + 1}`)
  const rowSelectable = editable && table.rows.length > 0

  /** Vùng chọn: mỏ neo + ô đang trỏ (chỉ số dòng/cột), như Excel. */
  const [selection, setSelection] = useState(null)
  const [dragging, setDragging] = useState(null)
  const [draftColumn, setDraftColumn] = useState(null)
  const [draftRow, setDraftRow] = useState(null)

  // Vùng chọn bị kẹp theo cấu trúc hiện tại: xoá cột/dòng không để lại vùng
  // chọn trỏ ra ngoài bảng.
  const bounded = selection && {
    anchor: {
      rowIndex: Math.min(selection.anchor.rowIndex, rows.length - 1),
      columnIndex: Math.min(selection.anchor.columnIndex, columns.length - 1),
    },
    focus: {
      rowIndex: Math.min(selection.focus.rowIndex, rows.length - 1),
      columnIndex: Math.min(selection.focus.columnIndex, columns.length - 1),
    },
  }
  const rect = bounded ? selectionRect(bounded.anchor, bounded.focus) : null
  const selectedCells = bounded
    ? selectionCells({ ...bounded, tableId: table.id }, { rows, columns })
    : []
  const focusCell = selectedCells.at(-1) ?? null
  const focusStyle = focusCell
    ? cellStyleAt(snapshot, {
        tableId: table.id,
        rowId: focusCell.rowId,
        columnIndex: focusCell.columnIndex,
      })
    : null
  const selectionLabel = rect ? `${describeRect(rect, columnLabels)} của ${tableLabel}` : ''

  const selectCell = (rowIndex, columnIndex, extend = false) => {
    const point = { rowIndex, columnIndex }
    setSelection((current) =>
      extend && current ? { ...current, focus: point } : { anchor: point, focus: point },
    )
  }

  const extendSelection = (rowIndex, columnIndex) => {
    setSelection((current) =>
      current ? { ...current, focus: { rowIndex, columnIndex } } : current,
    )
  }

  const selectColumn = (columnIndex) =>
    setSelection({
      anchor: { rowIndex: 0, columnIndex },
      focus: { rowIndex: Math.max(0, rows.length - 1), columnIndex },
    })

  const selectRow = (rowIndex) =>
    setSelection({
      anchor: { rowIndex, columnIndex: 0 },
      focus: { rowIndex, columnIndex: Math.max(0, columns.length - 1) },
    })

  // Kéo chọn: thả chuột ở đâu cũng kết thúc, kể cả ngoài bảng.
  useEffect(() => {
    if (dragging !== 'select') return undefined
    const stop = () => setDragging(null)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [dragging])

  /** Kích thước đang hiển thị: bản nháp lúc kéo thắng snapshot. */
  const widthOf = (column, index) =>
    draftColumn?.id === (column.id || index) ? draftColumn.width : column.width
  const heightOf = (row) => (draftRow?.id === row.id ? draftRow.height : row.height)
  const fixedLayout = columns.some((column, index) => Boolean(widthOf(column, index)))

  /** Thả tay nắm vùng chọn lên một ô khác: đè nội dung + định dạng sang đó. */
  const startMove = (event) => {
    if (!structure?.moveCells || !rect || event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const copy = event.altKey || event.ctrlKey || event.metaKey
    const source = selectedCells
    const finish = (upEvent) => {
      window.removeEventListener('pointerup', finish)
      setDragging(null)
      const target = document
        .elementFromPoint(upEvent.clientX, upEvent.clientY)
        ?.closest?.('[data-cell-row]')
      if (!target) return
      const targetRow = rows[Number(target.dataset.cellRow)]
      const targetColumnIndex = Number(target.dataset.cellCol)
      if (!targetRow || Number.isNaN(targetColumnIndex)) return
      structure.moveCells(table.id, source, targetRow.id, targetColumnIndex, { copy })
    }
    window.addEventListener('pointerup', finish)
    setDragging('move')
  }

  /** Phím tắt của vùng chọn: Delete xoá nội dung cả vùng như Excel. */
  const onGridKeyDown = (event) => {
    if (!rect || !structure?.clearCellsContent || isTextEntry(event.target)) return
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      structure.clearCellsContent(table.id, selectedCells)
    }
  }

  return (
    <section
      aria-label={withoutBookPages(table.title) || tableLabel}
      className="min-w-0 space-y-2"
    >
      {table.title && (
        <h4 className="whitespace-normal text-sm font-semibold text-slate-900">
          {withoutBookPages(table.title)}
        </h4>
      )}{' '}
      {cellEditable && rect && (
        <div className="flex flex-wrap items-start gap-2">
          <CellFormatToolbar
            style={focusStyle}
            cellLabel={selectionLabel}
            onChange={(patch) => structure.setCellsStyle(table.id, selectedCells, patch)}
          />
          <div className="flex flex-wrap items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 text-xs font-normal text-slate-700"
              aria-label={`Xoá nội dung ${selectionLabel}`}
              onClick={() => structure.clearCellsContent(table.id, selectedCells)}
            >
              Xoá nội dung
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 text-xs font-normal text-slate-700"
              aria-label={`Xoá định dạng ${selectionLabel}`}
              onClick={() => structure.clearCellsStyle(table.id, selectedCells)}
            >
              Xoá định dạng
            </Button>
            {structure.moveCells && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 cursor-move text-xs font-normal text-brand-700"
                aria-label={`Di chuyển ${selectionLabel}`}
                title="Giữ nút rồi kéo sang ô khác để đè nội dung (giữ Alt để sao chép)"
                onPointerDown={startMove}
              >
                Di chuyển ô
              </Button>
            )}
          </div>
        </div>
      )}
      <Table
        aria-label={`Bảng xem trước: ${table.title || withoutBookPages(snapshot?.title) || ''}`}
        containerClassName="rounded-md border border-slate-200"
        className={[
          'border-collapse [&_td]:border [&_td]:border-slate-200 [&_th]:border [&_th]:border-slate-200',
          fixedLayout ? 'table-fixed' : '',
        ].join(' ')}
        onKeyDown={onGridKeyDown}
        tabIndex={-1}
      >
        {hasHeader && (
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {labelledRows && (
                <TableHead scope="col" className="w-32 bg-slate-50/70 text-xs">
                  Mục
                </TableHead>
              )}
              {columns.map((column, columnIndex) => (
                <TableHead
                  key={column.id || `column-${columnIndex}`}
                  scope="col"
                  className="relative bg-slate-50/70 align-bottom text-xs leading-snug"
                  style={
                    fixedLayout
                      ? { width: `${widthOf(column, columnIndex) ?? DEFAULT_COLUMN_WIDTH}px` }
                      : undefined
                  }
                  onPointerDown={(event) => {
                    // Bấm vùng trống của tiêu đề (không phải ô nhập) chọn cả cột.
                    if (event.target === event.currentTarget && rowSelectable) {
                      selectColumn(columnIndex)
                      setDragging('select')
                    }
                  }}
                  onPointerEnter={() =>
                    dragging === 'select' &&
                    rowSelectable &&
                    extendSelection(rows.length - 1, columnIndex)
                  }
                >
                  {editable ? (
                    <div className="flex items-center gap-1">
                      <Input
                        aria-label={`Tên cột ${columnIndex + 1} của ${tableLabel}`}
                        value={column.label ?? ''}
                        maxLength={100}
                        className={STRUCTURE_INPUT_CLASS}
                        onChange={(event) =>
                          structure.renameColumn(table.id, column.id, event.target.value)
                        }
                      />
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Xoá cột ${columnIndex + 1} của ${tableLabel}`}
                        disabled={columns.length <= 1}
                        onClick={() => structure.removeColumn(table.id, column.id)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  ) : (
                    column.label || <span className="sr-only">Cột {columnIndex + 1}</span>
                  )}
                  {editable && structure?.setColumnWidth && (
                    <TableResizeHandle
                      orientation="vertical"
                      label={`Độ rộng cột ${columnIndex + 1} của ${tableLabel}`}
                      value={widthOf(column, columnIndex)}
                      onPreview={(width) => setDraftColumn({ id: column.id || columnIndex, width })}
                      onCommit={(width) => {
                        setDraftColumn(null)
                        structure.setColumnWidth(table.id, column.id, width)
                      }}
                    />
                  )}
                </TableHead>
              ))}
              {editable && (
                <TableHead scope="col" className="w-12 bg-slate-50/70 p-1">
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Thêm cột vào ${tableLabel}`}
                    title="Thêm cột"
                    disabled={columns.length >= MAX_TABLE_COLUMNS}
                    onClick={() => structure.addColumn(table.id)}
                  >
                    <Plus size={16} />
                  </Button>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
        )}
        <TableBody>
          {rows.map((row, rowIndex) => (
            <TableRow
              key={row.id}
              className="hover:bg-transparent"
              style={heightOf(row) ? { height: `${heightOf(row)}px` } : undefined}
            >
              {labelledRows && (
                <TableHead
                  scope="row"
                  className={
                    inlineRowLabels && rowIndex === 0
                      ? 'min-w-24 bg-slate-50/40 align-top text-xs font-medium text-slate-700'
                      : 'relative w-32 bg-slate-50/40 align-top text-xs font-medium text-slate-700'
                  }
                >
                  <RowLabel
                    table={table}
                    row={row}
                    rowIndex={rowIndex}
                    editable={editable}
                    tableLabel={tableLabel}
                    onRename={(label) => structure.renameRow(table.id, row.id, label)}
                    onSelect={() => selectRow(rowIndex)}
                  />
                  {rowSelectable && structure?.setRowHeight && (
                    <TableResizeHandle
                      orientation="horizontal"
                      label={`Chiều cao dòng ${rowIndex + 1} của ${tableLabel}`}
                      value={heightOf(row)}
                      onPreview={(height) => setDraftRow({ id: row.id, height })}
                      onCommit={(height) => {
                        setDraftRow(null)
                        structure.setRowHeight(table.id, row.id, height)
                      }}
                    />
                  )}
                </TableHead>
              )}
              {columns.map((column, columnIndex) => {
                // Bảng có nhãn ở cột đầu → ô đầu của dòng là nhãn, không phải ô dữ liệu.
                if (inlineRowLabels && columnIndex === 0) {
                  return (
                    <TableHead
                      key={`${row.id}-label`}
                      scope="row"
                      className="relative min-w-24 bg-slate-50/40 align-top text-xs font-medium text-slate-700"
                    >
                      <RowLabel
                        table={table}
                        row={row}
                        rowIndex={rowIndex}
                        editable={editable}
                        tableLabel={tableLabel}
                        onRename={(label) => structure.renameRow(table.id, row.id, label)}
                        onSelect={() => selectRow(rowIndex)}
                      />
                      {rowSelectable && structure?.setRowHeight && (
                        <TableResizeHandle
                          orientation="horizontal"
                          label={`Chiều cao dòng ${rowIndex + 1} của ${tableLabel}`}
                          value={heightOf(row)}
                          onPreview={(height) => setDraftRow({ id: row.id, height })}
                          onCommit={(height) => {
                            setDraftRow(null)
                            structure.setRowHeight(table.id, row.id, height)
                          }}
                        />
                      )}
                    </TableHead>
                  )
                }
                const cell = Array.isArray(row.cells) ? (row.cells[columnIndex] ?? null) : null
                const columnLabel = column.label || `Cột ${columnIndex + 1}`
                const cellCoords = { tableId: table.id, rowId: row.id, columnIndex }
                const style = cellStyleAt(snapshot, cellCoords)
                const fieldId = cellFieldId(cell)
                const field = fieldId ? fieldById.get(fieldId) : null
                const text = cellText(cell)
                const point = { rowIndex, columnIndex }
                const inSelection = rectContains(rect, point)
                const isFocus =
                  inSelection &&
                  focusCell?.rowIndex === rowIndex &&
                  focusCell?.columnIndex === columnIndex
                const pointer = {
                  onPointerDown: (event) => {
                    if (event.button !== 0) return
                    selectCell(rowIndex, columnIndex, event.shiftKey)
                    setDragging('select')
                  },
                  onPointerEnter: () =>
                    dragging === 'select' && extendSelection(rowIndex, columnIndex),
                }
                const cellClass = [
                  'relative align-top',
                  inSelection ? SELECTED_CELL_CLASS : '',
                ].join(' ')
                // Chế độ soạn bài: mỗi ô là **một** ô gõ được nội dung của
                // chính bài tập (câu hỏi in trong ô hoặc chữ của sách) — không
                // phải ô trả lời của bệnh nhân.
                if (cellEditable) {
                  return (
                    <TableCell
                      key={`${row.id}-${column.id || columnIndex}`}
                      data-cell-row={rowIndex}
                      data-cell-col={columnIndex}
                      className={`${cellClass} p-0`}
                      style={cellStyleToCss(style)}
                      {...pointer}
                    >
                      <CellContentEditor
                        value={field ? (field.placeholder ?? '') : (text ?? '')}
                        ariaLabel={`Nội dung ô ${columnLabel} của ${tableLabel}`}
                        active={isFocus}
                        onFocus={() => {
                          // Ô đã nằm trong vùng chọn (Shift+bấm, kéo qua) thì
                          // không thu vùng về một ô khi trình duyệt focus nó.
                          if (!inSelection) selectCell(rowIndex, columnIndex)
                        }}
                        onChange={(next) =>
                          structure.setCellContent(table.id, row.id, columnIndex, next)
                        }
                        style={cellStyleToCss(style)}
                      />
                      {isFocus && structure?.moveCells && (
                        <MoveHandle
                          label={`Kéo để đè ${selectionLabel}`}
                          onPointerDown={startMove}
                        />
                      )}
                    </TableCell>
                  )
                }
                if (text) {
                  return (
                    <TableCell
                      key={`${row.id}-${column.id || columnIndex}`}
                      data-cell-row={rowIndex}
                      data-cell-col={columnIndex}
                      className={`${cellClass} cursor-cell text-xs leading-snug text-slate-600`}
                      style={cellStyleToCss(style)}
                      {...pointer}
                    >
                      {text}
                    </TableCell>
                  )
                }
                return (
                  <TableCell
                    key={`${row.id}-${column.id || columnIndex}`}
                    data-cell-row={rowIndex}
                    data-cell-col={columnIndex}
                    className={`${cellClass} p-0`}
                    style={cellStyleToCss(style)}
                    {...pointer}
                  >
                    {field ? (
                      <CellInput
                        field={field}
                        id={`worksheet-field-${table.id}-${row.id}-${field.id}`}
                        value={answers?.[field.id] ?? ''}
                        onChange={onChange}
                        readOnly={inputsLocked}
                      />
                    ) : (
                      <span className="block min-h-10" />
                    )}
                  </TableCell>
                )
              })}
              {editable && (
                <TableCell className="w-12 p-1 align-top">
                  {table.rows.length > 0 && (
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Xoá dòng ${rowIndex + 1} của ${tableLabel}`}
                      title="Xoá dòng"
                      disabled={table.rows.length <= 1}
                      onClick={() => structure.removeRow(table.id, row.id)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
        {editable && (
          <TableFooter>
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length + (labelledRows ? 1 : 0) + 1} className="p-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="w-full justify-start text-xs font-semibold text-brand-700 hover:bg-brand-50"
                  aria-label={`Thêm dòng vào ${tableLabel}`}
                  disabled={table.rows.length >= MAX_TABLE_ROWS}
                  onClick={() => structure.addRow(table.id)}
                >
                  <Plus size={14} /> Thêm dòng
                </Button>
              </TableCell>
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </section>
  )
}

/** Nhãn của dòng — ô nhập khi sửa được, chữ in khi chỉ xem. */
function RowLabel({ table, row, rowIndex, editable, tableLabel, onRename, onSelect }) {
  if (editable && table.rows.length > 0) {
    return (
      <Input
        aria-label={`Nhãn dòng ${rowIndex + 1} của ${tableLabel}`}
        value={row.label ?? ''}
        maxLength={100}
        className={STRUCTURE_INPUT_CLASS}
        onChange={(event) => onRename(event.target.value)}
      />
    )
  }
  return (
    <button
      type="button"
      className="cursor-pointer text-left"
      aria-label={`Chọn dòng ${rowIndex + 1} của ${tableLabel}`}
      onClick={onSelect}
    >
      {row.label}
    </button>
  )
}

/** Tay nắm góc dưới–phải ô đang chọn — kéo sang ô khác để đè nội dung sang đó. */
function MoveHandle({ label, onPointerDown }) {
  return (
    <span
      role="button"
      tabIndex={-1}
      aria-label={label}
      title="Kéo sang ô khác để đè nội dung (giữ Alt để sao chép)"
      className="absolute -bottom-1 -right-1 z-10 h-3 w-3 cursor-move rounded-sm border border-white bg-brand-600 shadow-sm"
      onPointerDown={onPointerDown}
    />
  )
}
