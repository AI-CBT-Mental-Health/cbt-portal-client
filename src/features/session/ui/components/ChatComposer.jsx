import { Send } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

/**
 * Composer để nhập và gửi message.
 * @param {Object} props
 * @param {(content: string) => void} props.onSend
 * @param {boolean=} props.disabled
 */
export function ChatComposer({ onSend, disabled }) {
  const [value, setValue] = useState('')

  const handleSend = () => {
    const content = value.trim()
    if (!content || disabled) return
    onSend(content)
    setValue('')
  }

  return (
    <div className="flex items-end gap-2 border-t bg-background p-3">
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
          }
        }}
        placeholder="Chia sẻ suy nghĩ của bạn..."
        rows={2}
        disabled={disabled}
        className="resize-none"
      />
      <Button onClick={handleSend} disabled={disabled || !value.trim()} size="icon">
        <Send className="h-4 w-4" />
      </Button>
    </div>
  )
}
