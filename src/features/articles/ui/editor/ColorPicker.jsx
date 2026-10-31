import { Baseline, ChevronDown, Highlighter, X } from 'lucide-react'
import { useState } from 'react'

import { ToolbarButton } from './ToolbarButton'

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

/** Word-like palette: dark text tones + accent colours. */
const TEXT_COLORS = [
  '#0f172a',
  '#475569',
  '#94a3b8',
  '#dc2626',
  '#ea580c',
  '#ca8a04',
  '#16a34a',
  '#0d9488',
  '#2563eb',
  '#7c3aed',
  '#db2777',
  '#92400e',
]

/** Light tones so highlighted text stays readable (AA contrast on dark text). */
const HIGHLIGHT_COLORS = [
  '#fef08a',
  '#fde68a',
  '#fed7aa',
  '#fecaca',
  '#fbcfe8',
  '#e9d5ff',
  '#c7d2fe',
  '#bfdbfe',
  '#a5f3fc',
  '#bbf7d0',
  '#d9f99d',
  '#e2e8f0',
]

const MODES = {
  text: {
    label: 'Màu chữ',
    icon: Baseline,
    colors: TEXT_COLORS,
    apply: (chain, color) => chain.setColor(color),
    clear: (chain) => chain.unsetColor(),
    clearLabel: 'Màu mặc định',
  },
  highlight: {
    label: 'Tô sáng',
    icon: Highlighter,
    colors: HIGHLIGHT_COLORS,
    apply: (chain, color) => chain.setHighlight({ color }),
    clear: (chain) => chain.unsetHighlight(),
    clearLabel: 'Bỏ tô sáng',
  },
}

/**
 * Colour dropdown for text colour or highlight.
 *
 * @param {{editor: object, mode: 'text'|'highlight', value: string}} props
 */
export function ColorPicker({ editor, mode, value }) {
  const [open, setOpen] = useState(false)
  const config = MODES[mode]
  const Icon = config.icon

  const pick = (color) => {
    const chain = editor.chain().focus()
    ;(color ? config.apply(chain, color) : config.clear(chain)).run()
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <ToolbarButton label={config.label} active={Boolean(value)}>
          <span className="relative flex flex-col items-center">
            <Icon />
            <span
              aria-hidden="true"
              className="mt-[-2px] h-1 w-4 rounded-sm border border-slate-300"
              style={{ backgroundColor: value || 'transparent' }}
            />
          </span>
          <ChevronDown className="!size-3 opacity-60" />
        </ToolbarButton>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto p-2"
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <div role="group" aria-label={config.label} className="grid grid-cols-6 gap-1.5">
          {config.colors.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`${config.label} ${color}`}
              aria-pressed={value === color}
              onClick={() => pick(color)}
              className="h-6 w-6 rounded-md border border-slate-300 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 aria-pressed:ring-2 aria-pressed:ring-brand-600"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => pick('')}
          className="mt-1 flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
        >
          <X className="h-3.5 w-3.5" /> {config.clearLabel}
        </button>
      </PopoverContent>
    </Popover>
  )
}
