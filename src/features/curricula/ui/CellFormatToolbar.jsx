import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  PaintBucket,
  Strikethrough,
  Underline,
} from 'lucide-react'

import { CELL_FILL_COLORS, CELL_FONT_SIZES, CELL_TEXT_COLORS } from '../domain/worksheetCellStyle'

import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

/**
 * @file Thanh định dạng của ô đang chọn — "Format Cells" thu gọn kiểu Excel.
 *
 * Chỉ hiện khi bảng đang ở chế độ sửa cấu trúc **và** có một ô được chọn. Mọi
 * thay đổi đi qua `onChange(patch)`, nơi cha hợp nhất mẩu thay đổi vào style
 * của field (ô nhập) hay của ô (chữ in sẵn / ô trống). Không giữ state riêng:
 * style hiển thị luôn là style thật của snapshot.
 */

const TOGGLES = [
  { key: 'bold', label: 'In đậm', icon: Bold },
  { key: 'italic', label: 'In nghiêng', icon: Italic },
  { key: 'underline', label: 'Gạch chân', icon: Underline },
  { key: 'strike', label: 'Gạch ngang', icon: Strikethrough },
]

const ALIGNS = [
  { value: 'left', label: 'Căn trái', icon: AlignLeft },
  { value: 'center', label: 'Căn giữa', icon: AlignCenter },
  { value: 'right', label: 'Căn phải', icon: AlignRight },
]

const DEFAULT_SIZE_LABEL = 'Mặc định'

/**
 * @param {object} props
 * @param {object|null} props.style - style hiện tại của ô
 * @param {(patch: object) => void} props.onChange
 * @param {string} props.cellLabel - mô tả ô, cho nhãn truy cập
 */
export function CellFormatToolbar({ style, onChange, cellLabel }) {
  const current = style || {}
  return (
    <div
      role="toolbar"
      aria-label={`Định dạng ô ${cellLabel}`}
      className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/95 px-2 py-1.5"
    >
      {TOGGLES.map(({ key, label, icon: Icon }) => (
        <Button
          key={key}
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`${label} ô ${cellLabel}`}
          aria-pressed={current[key] === true}
          className="aria-pressed:bg-brand-600/10 aria-pressed:text-brand-700"
          onClick={() => onChange({ [key]: current[key] !== true })}
        >
          <Icon />
        </Button>
      ))}

      <span aria-hidden="true" className="mx-1 h-6 w-px bg-slate-200" />

      <Select
        value={current.fontSize ? String(current.fontSize) : 'default'}
        onValueChange={(value) =>
          onChange({ fontSize: value === 'default' ? undefined : Number(value) })
        }
      >
        <SelectTrigger
          aria-label={`Cỡ chữ ô ${cellLabel}`}
          className="h-8 w-[110px] border-slate-200 text-xs"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="default">{DEFAULT_SIZE_LABEL}</SelectItem>
          {CELL_FONT_SIZES.map((size) => (
            <SelectItem key={size} value={String(size)}>
              {size} px
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <ColorMenu
        label="Màu chữ"
        icon={Bold}
        colors={CELL_TEXT_COLORS}
        value={current.color}
        onPick={(color) => onChange({ color })}
        clearLabel="Màu chữ mặc định"
        cellLabel={cellLabel}
      />
      <ColorMenu
        label="Màu nền"
        icon={PaintBucket}
        colors={CELL_FILL_COLORS}
        value={current.background}
        onPick={(background) => onChange({ background })}
        clearLabel="Không tô nền"
        cellLabel={cellLabel}
      />

      <span aria-hidden="true" className="mx-1 h-6 w-px bg-slate-200" />

      {ALIGNS.map(({ value, label, icon: Icon }) => (
        <Button
          key={value}
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`${label} cho ô ${cellLabel}`}
          aria-pressed={(current.align || 'left') === value}
          className="aria-pressed:bg-brand-600/10 aria-pressed:text-brand-700"
          onClick={() => onChange({ align: value === 'left' ? undefined : value })}
        >
          <Icon />
        </Button>
      ))}
    </div>
  )
}

/** Menu màu — chọn nhanh từ bảng màu của design system. */
function ColorMenu({ label, icon: Icon, colors, value, onPick, clearLabel, cellLabel }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`${label} ô ${cellLabel}`}
          aria-pressed={Boolean(value)}
          className="aria-pressed:bg-brand-600/10"
        >
          <span className="flex flex-col items-center">
            <Icon />
            <span
              aria-hidden="true"
              className="mt-[-3px] h-1 w-4 rounded-sm border border-slate-300"
              style={{ backgroundColor: value || 'transparent' }}
            />
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        <div role="group" aria-label={label} className="grid grid-cols-6 gap-1.5">
          {colors.map((color) => (
            <Button
              key={color}
              type="button"
              variant="ghost"
              aria-label={`${label} ${color}`}
              aria-pressed={value === color}
              className="h-6 w-6 rounded-md border border-slate-300 p-0 hover:bg-transparent aria-pressed:ring-2 aria-pressed:ring-brand-600"
              style={{ backgroundColor: color }}
              onClick={() => onPick(color)}
            />
          ))}
        </div>
        <Button
          type="button"
          variant="ghost"
          className="mt-1 h-auto w-full justify-start px-2 py-1.5 text-xs font-normal text-slate-700"
          onClick={() => onPick(undefined)}
        >
          {clearLabel}
        </Button>
      </PopoverContent>
    </Popover>
  )
}
