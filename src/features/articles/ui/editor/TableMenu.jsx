import { ChevronDown, Table as TableIcon } from 'lucide-react'

import { ToolbarButton } from './ToolbarButton'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

/** Table actions available while the cursor is inside a table. */
const TABLE_ACTIONS = [
  { label: 'Thêm hàng phía trên', run: (c) => c.addRowBefore() },
  { label: 'Thêm hàng phía dưới', run: (c) => c.addRowAfter() },
  { label: 'Thêm cột bên trái', run: (c) => c.addColumnBefore() },
  { label: 'Thêm cột bên phải', run: (c) => c.addColumnAfter() },
  null,
  { label: 'Gộp / tách ô', run: (c) => c.mergeOrSplit() },
  { label: 'Bật/tắt hàng tiêu đề', run: (c) => c.toggleHeaderRow() },
  null,
  { label: 'Xoá hàng', run: (c) => c.deleteRow(), danger: true },
  { label: 'Xoá cột', run: (c) => c.deleteColumn(), danger: true },
  { label: 'Xoá bảng', run: (c) => c.deleteTable(), danger: true },
]

/**
 * Insert a table, or edit rows/columns of the current table.
 *
 * @param {{editor: object, inTable: boolean}} props
 */
export function TableMenu({ editor, inTable }) {
  const exec = (fn) => fn(editor.chain().focus()).run()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ToolbarButton label="Bảng" active={inTable}>
          <TableIcon />
          <ChevronDown className="!size-3 opacity-60" />
        </ToolbarButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" onCloseAutoFocus={(e) => e.preventDefault()}>
        <DropdownMenuItem
          onSelect={() => exec((c) => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }))}
        >
          Chèn bảng 3 × 3
        </DropdownMenuItem>
        {inTable &&
          TABLE_ACTIONS.map((action, i) =>
            action === null ? (
              <DropdownMenuSeparator key={`sep-${i}`} />
            ) : (
              <DropdownMenuItem
                key={action.label}
                onSelect={() => exec(action.run)}
                className={action.danger ? 'text-rose-700 focus:text-rose-700' : undefined}
              >
                {action.label}
              </DropdownMenuItem>
            ),
          )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
