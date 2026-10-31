import { ArrowUp } from 'lucide-react'

import { Button, Textarea } from '@/components/ui'

/**
 * iOS-style pill composer. Enter sends, Shift+Enter breaks the line. The send
 * button is a circle that only lights up once there is something to send.
 */
export function ChatComposer({ value, onChange, onSend }) {
  const canSend = value.trim().length > 0
  return (
    <div className="flex items-end gap-2 rounded-[1.75rem] bg-slate-100 py-1.5 pl-5 pr-1.5">
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Nhập tin nhắn… (Enter để gửi, Shift+Enter xuống dòng)"
        aria-label="Tin nhắn"
        rows={1}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            onSend()
          }
        }}
        className="max-h-32 min-h-9 flex-1 resize-none rounded-none border-0 bg-transparent px-0 py-1.5 text-base leading-snug text-slate-900 placeholder:text-slate-400 focus-visible:ring-0"
      />
      <Button
        onClick={onSend}
        disabled={!canSend}
        aria-label="Gửi"
        title="Gửi"
        variant="brand"
        size="icon"
        className="h-9 w-9 shrink-0 rounded-full disabled:bg-slate-300 disabled:opacity-100"
      >
        <ArrowUp className="size-5" strokeWidth={2.5} aria-hidden="true" />
      </Button>
    </div>
  )
}
