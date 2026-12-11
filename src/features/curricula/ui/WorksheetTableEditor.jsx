import { useMemo } from 'react'

import { normalizeWorksheetTables } from '../domain/worksheetCell'
import {
  addTableColumn,
  addTableRow,
  clearCellsContent,
  clearCellsStyle,
  isInputTable,
  moveCells,
  removeTableColumn,
  removeTableRow,
  renameTableColumn,
  renameTableRow,
  setCellContent,
  setCellsStyle,
  setCellStyle,
  setTableColumnWidth,
  setTableRowHeight,
} from '../domain/worksheetStructure'

import { WorksheetForm } from './WorksheetForm'

/**
 * @file Bảng worksheet + sửa cấu trúc bảng **trực tiếp trên bảng**.
 *
 * Tham vấn viên cần bảng khác sách ở vài chỗ: thêm dòng cho bệnh nhân có nhiều
 * tình huống hơn, thêm cột cho một khía cạnh riêng, đổi tên cột cho khớp ngữ
 * cảnh. Mọi thao tác diễn ra ngay trên bảng như một bảng tính:
 *
 *  - nhãn cột sửa tại chỗ trong ô tiêu đề, nút xoá cột nằm cạnh nhãn;
 *  - nút xoá dòng nằm ở cuối chính dòng đó;
 *  - "Thêm cột" ở cuối hàng tiêu đề, "Thêm dòng" ở chân bảng.
 *
 * Không có panel nút rời bên dưới bảng: bảng nào sửa được thì tự hiện công cụ,
 * bảng chỉ có chữ in sẵn của sách ("Danh sách tâm trạng") thì không.
 *
 * Mọi thay đổi đi qua `worksheetStructure.js` — nơi sinh field mới cho ô mới và
 * dọn field của ô đã bỏ, nên snapshot vẫn hợp lệ khi gửi backend.
 *
 * `readOnly` dùng cho người làm bài và cho bản xem lại bài nộp.
 */
export function WorksheetTableEditor({
  snapshot,
  answers,
  onChange,
  onSnapshotChange,
  readOnly = false,
  inputsReadOnly = false,
}) {
  const structure = useMemo(
    () => ({ fields: snapshot?.fields ?? [], layout: snapshot?.layout ?? null }),
    [snapshot],
  )
  const tables = useMemo(() => normalizeWorksheetTables(snapshot?.layout), [snapshot?.layout])
  const editableTables = useMemo(() => tables.filter(isInputTable), [tables])
  const editableTableIds = useMemo(
    () => new Set(editableTables.map((table) => table.id)),
    [editableTables],
  )

  if (!snapshot) return null

  // Chỉ cần một bảng là bật được công cụ: bảng chữ in sẵn của sách vẫn cho
  // sửa **nội dung và định dạng** từng ô, chỉ không cho thêm/xoá dòng–cột
  // (xem `editableTableIds` bên dưới).
  const editable = !readOnly && Boolean(onSnapshotChange) && tables.length > 0

  /** Áp một phép sửa cấu trúc rồi trả snapshot mới cho cha. */
  const apply = (next) => {
    if (!onSnapshotChange || !next || next === structure) return
    onSnapshotChange({ ...snapshot, fields: next.fields, layout: next.layout })
  }

  const handlers = editable
    ? {
        addRow: (tableId) => apply(addTableRow(structure, tableId)),
        addColumn: (tableId) => apply(addTableColumn(structure, tableId)),
        removeRow: (tableId, rowId) => apply(removeTableRow(structure, tableId, rowId)),
        removeColumn: (tableId, columnId) => apply(removeTableColumn(structure, tableId, columnId)),
        renameColumn: (tableId, columnId, label) =>
          apply(renameTableColumn(structure, tableId, columnId, label)),
        renameRow: (tableId, rowId, label) =>
          apply(renameTableRow(structure, tableId, rowId, label)),
        setCellContent: (tableId, rowId, columnIndex, text) =>
          apply(setCellContent(structure, tableId, rowId, columnIndex, text)),
        setCellStyle: (tableId, rowId, columnIndex, patch) =>
          apply(setCellStyle(structure, tableId, rowId, columnIndex, patch)),
        setCellsStyle: (tableId, cells, patch) =>
          apply(setCellsStyle(structure, tableId, cells, patch)),
        clearCellsContent: (tableId, cells) => apply(clearCellsContent(structure, tableId, cells)),
        clearCellsStyle: (tableId, cells) => apply(clearCellsStyle(structure, tableId, cells)),
        moveCells: (tableId, source, targetRowId, targetColumnIndex, options) =>
          apply(moveCells(structure, tableId, source, targetRowId, targetColumnIndex, options)),
        setColumnWidth: (tableId, columnId, width) =>
          apply(setTableColumnWidth(structure, tableId, columnId, width)),
        setRowHeight: (tableId, rowId, height) =>
          apply(setTableRowHeight(structure, tableId, rowId, height)),
      }
    : null

  return (
    <div className="min-w-0 space-y-4">
      <WorksheetForm
        snapshot={snapshot}
        answers={answers}
        onChange={onChange}
        readOnly={readOnly}
        inputsReadOnly={inputsReadOnly}
        structure={handlers ? { ...handlers, tableIds: editableTableIds } : null}
      />
    </div>
  )
}
