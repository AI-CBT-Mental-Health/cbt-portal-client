import { Link as LinkIcon, Unlink } from 'lucide-react'
import { useState } from 'react'

import { ToolbarButton } from './ToolbarButton'

import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

/** Only web/mail/phone links are accepted (blocks `javascript:` and `data:`). */
export function normalizeLinkHref(raw) {
  const value = String(raw ?? '').trim()
  if (!value) return ''
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return ''
  return `https://${value.replace(/^\/+/, '')}`
}

/**
 * Insert / edit / remove a hyperlink on the current selection.
 *
 * @param {{editor: object, active: boolean, href: string}} props
 */
export function LinkButton({ editor, active, href }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')

  const handleOpenChange = (next) => {
    if (next) {
      setDraft(href || '')
      setError('')
    }
    setOpen(next)
  }

  const apply = (e) => {
    e.preventDefault()
    const url = normalizeLinkHref(draft)
    if (!url) {
      setError('Liên kết phải bắt đầu bằng http(s)://, mailto: hoặc tel:')
      return
    }
    const chain = editor.chain().focus().extendMarkRange('link')
    if (editor.state.selection.empty && !active) {
      // No selection: insert the URL itself as linked text.
      chain.insertContent({ type: 'text', text: url, marks: [{ type: 'link', attrs: { href: url } }] }).run()
    } else {
      chain.setLink({ href: url }).run()
    }
    setOpen(false)
  }

  const remove = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run()
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <ToolbarButton label="Chèn liên kết (Ctrl+K)" active={active}>
          <LinkIcon />
        </ToolbarButton>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        {/* Not a <form>: this popover is portaled but still logically inside the article form. */}
        <div className="space-y-2" onKeyDown={(e) => e.key === 'Enter' && apply(e)}>
          <Label htmlFor="editor-link-url" className="text-xs">
            Địa chỉ liên kết
          </Label>
          <Input
            id="editor-link-url"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="https://..."
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'editor-link-error' : undefined}
          />
          {error && (
            <p id="editor-link-error" role="alert" className="text-xs text-rose-700">
              {error}
            </p>
          )}
          <div className="flex justify-between gap-2">
            {active ? (
              <Button type="button" size="sm" variant="ghost" onClick={remove}>
                <Unlink className="h-3.5 w-3.5" /> Gỡ liên kết
              </Button>
            ) : (
              <span />
            )}
            <Button type="button" size="sm" onClick={apply}>
              Áp dụng
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
