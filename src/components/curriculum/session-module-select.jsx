import { BookOpenText, ChevronDown, Search, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'

import { ModuleDetailDialog } from './module-detail-dialog'

import { Button, Input } from '@/components/ui'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { CBT_REFERENCE_CATALOG } from '@/features/curricula/data/cbtReferenceCatalog'

const CBT_SESSION_MODULES = CBT_REFERENCE_CATALOG.modules.filter(
  (module) => module.sourceId === 'provider-guide',
)

function searchText(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
}

function ModulePreviewButton({ module, onClick }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClick}
          aria-label={`Xem nội dung Module ${module.number}`}
          className="shrink-0 gap-1 text-brand-700"
        >
          <BookOpenText className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Chi tiết</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent className="block max-w-sm space-y-1 bg-slate-900 p-3 text-white">
        <p className="font-semibold">
          Module {module.number}: {module.title}
        </p>
        <p>{module.objectives.join('. ')}</p>
        <p>VA MIRECC 2021 · Bấm để đọc nội dung sách.</p>
      </TooltipContent>
    </Tooltip>
  )
}

export function SessionModuleSelect({ value = [], onChange, disabled = false }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState(null)
  const triggerRef = useRef(null)
  const returnFocusRef = useRef(null)
  const openingDetailRef = useRef(false)
  const selected = new Set(value)
  const modules = CBT_SESSION_MODULES.filter((module) =>
    searchText(`Module ${module.number} ${module.title} ${module.objectives.join(' ')}`).includes(
      searchText(query),
    ),
  )
  const showDetail = (module) => {
    returnFocusRef.current = open ? triggerRef.current : document.activeElement
    openingDetailRef.current = open
    setOpen(false)
    setDetail(module)
  }
  const toggle = (moduleId, checked) =>
    onChange(
      checked ? [...new Set([...value, moduleId])] : value.filter((item) => item !== moduleId),
    )

  return (
    <TooltipProvider delayDuration={300}>
      <div className="space-y-3">
        <p id={`${id}-label`} className="text-sm font-semibold">
          Module CBT trong buổi này
        </p>
        <p id={`${id}-help`} className="text-xs text-slate-500">
          Mỗi buổi có thể kết hợp nhiều module; một module có thể luyện tập qua nhiều buổi. Chọn
          theo vấn đề và mục tiêu điều trị, không cần dùng đủ 18 module. Mục tiêu và agenda được gợi
          ý theo module; hãy rà soát và điều chỉnh cho từng bệnh nhân.
        </p>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              ref={triggerRef}
              aria-label="Chọn module CBT"
              aria-describedby={`${id}-help ${id}-selection`}
              className="h-auto min-h-10 w-full justify-between gap-3 text-left"
            >
              <span id={`${id}-selection`} aria-live="polite">
                {selected.size ? `${selected.size} module đã chọn` : 'Chọn module CBT từ sách'}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-[min(42rem,calc(100vw-3rem))] gap-0 p-0"
            onCloseAutoFocus={(event) => {
              if (openingDetailRef.current) {
                event.preventDefault()
                openingDetailRef.current = false
              }
            }}
          >
            <div className="flex items-center gap-2 border-b p-3">
              <Search className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <Input
                aria-label="Tìm module CBT"
                placeholder="Tìm tên, số module hoặc kỹ năng…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <div
              role="group"
              aria-labelledby={`${id}-label`}
              className="max-h-[min(22rem,45dvh)] overflow-y-auto overscroll-contain p-2"
            >
              {!modules.length && (
                <p className="p-4 text-sm text-slate-500">Không tìm thấy module phù hợp.</p>
              )}
              {modules.map((module) => (
                <div
                  key={module.id}
                  className="flex items-start gap-3 rounded-md p-3 hover:bg-slate-50"
                >
                  <Checkbox
                    id={`${id}-${module.id}`}
                    checked={selected.has(module.id)}
                    disabled={disabled}
                    onCheckedChange={(checked) => toggle(module.id, checked === true)}
                    className="mt-1"
                  />
                  <label
                    htmlFor={`${id}-${module.id}`}
                    className="min-w-0 flex-1 cursor-pointer text-sm"
                  >
                    <span className="block font-medium">
                      Module {module.number}: {module.title}
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">VA MIRECC 2021</span>
                  </label>
                  <ModulePreviewButton module={module} onClick={() => showDetail(module)} />
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t p-3">
              <span className="text-xs text-slate-500">Đã chọn {selected.size} / 18 module</span>
              <Button type="button" size="sm" onClick={() => setOpen(false)}>
                Xong
              </Button>
            </div>
          </PopoverContent>
        </Popover>
        {selected.size > 0 && (
          <ul className="space-y-2" aria-label="Module đã chọn">
            {CBT_SESSION_MODULES.filter((module) => selected.has(module.id)).map((module) => (
              <li
                key={module.id}
                className="flex items-center gap-2 rounded-lg border border-brand-100 bg-brand-50/40 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    Module {module.number}: {module.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{module.objectives.join(' · ')}</p>
                </div>
                <ModulePreviewButton module={module} onClick={() => showDetail(module)} />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={disabled}
                  aria-label={`Bỏ Module ${module.number}`}
                  onClick={() => toggle(module.id, false)}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <ModuleDetailDialog
        module={detail}
        onClose={() => setDetail(null)}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          const target = returnFocusRef.current
          if (target?.isConnected) target.focus({ preventScroll: true })
        }}
      />
    </TooltipProvider>
  )
}

export function SessionModuleList({ moduleIds = [] }) {
  const [detail, setDetail] = useState(null)
  const modules = CBT_SESSION_MODULES.filter((module) => moduleIds.includes(module.id))
  if (!modules.length) return null
  return (
    <TooltipProvider delayDuration={300}>
      <section className="space-y-2" aria-label="Module của buổi điều trị">
        <h3 className="text-sm font-semibold">Module CBT</h3>
        <ul className="space-y-1 text-sm">
          {modules.map((module) => (
            <li
              key={module.id}
              className="flex items-center justify-between gap-2 rounded-lg border p-2"
            >
              <span>
                Module {module.number}: {module.title}
              </span>
              <ModulePreviewButton module={module} onClick={() => setDetail(module)} />
            </li>
          ))}
        </ul>
      </section>
      <ModuleDetailDialog module={detail} onClose={() => setDetail(null)} />
    </TooltipProvider>
  )
}
