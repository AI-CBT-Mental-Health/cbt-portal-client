import { Smile } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'

import { searchChatMedia, chatMediaUrl, encodeChatMedia } from '../domain/chatMedia'

import { Button, Popover, PopoverTrigger, PopoverContent } from '@/components/ui'

const EmojiPicker = lazy(() => import('emoji-picker-react'))

export function ChatMediaPicker({ disabled, onEmoji, onSendMedia }) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('emoji')
  const [query, setQuery] = useState('')
  const results = searchChatMedia(query)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9 shrink-0 rounded-full text-slate-500"
          aria-label="Biểu cảm, sticker và GIF"
          disabled={disabled}
        >
          <Smile aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        className="w-[min(352px,calc(100vw-24px))] gap-2 p-2"
        aria-label="Chọn biểu cảm, sticker hoặc GIF"
      >
        <div className="flex gap-1" role="group" aria-label="Loại nội dung">
          {[
            ['emoji', 'Biểu cảm'],
            ['sticker', 'Sticker'],
            ['gif', 'GIF'],
          ].map(([id, label]) => (
            <Button
              key={id}
              type="button"
              size="sm"
              variant={tab === id ? 'secondary' : 'ghost'}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
            >
              {label}
            </Button>
          ))}
        </div>
        {tab === 'emoji' ? (
          <Suspense fallback={<p role="status">Đang tải biểu cảm…</p>}>
            <EmojiPicker
              emojiStyle="native"
              width="100%"
              height={340}
              searchPlaceholder="Tìm biểu cảm"
              previewConfig={{ showPreview: false }}
              onEmojiClick={(data) => {
                onEmoji(data.emoji)
                setOpen(false)
              }}
            />
          </Suspense>
        ) : (
          <>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={tab === 'gif' ? 'Tìm GIF' : 'Tìm sticker'}
              placeholder="Tìm: vui, mèo, cảm ơn, happy…"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            />
            <p role="status" className="px-1 text-xs text-slate-500">
              {results.length
                ? `${results.length} ${tab === 'gif' ? 'GIF' : 'sticker'}`
                : 'Không tìm thấy. Hãy thử từ khóa khác.'}
            </p>
            <div className="grid max-h-72 grid-cols-4 gap-2 overflow-y-auto">
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`${tab === 'gif' ? 'GIF' : 'Sticker'} ${item.label}`}
                  className="cursor-pointer rounded-lg p-2 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-brand-600"
                  onClick={() => {
                    if (onSendMedia(encodeChatMedia(item.id, tab))) setOpen(false)
                  }}
                >
                  <img
                    src={chatMediaUrl(item.id, tab)}
                    alt={item.label}
                    width="64"
                    height="64"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                </button>
              ))}
            </div>
            <p className="px-1 text-xs text-slate-500">
              <a
                href="https://googlefonts.github.io/noto-emoji-animation/"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                Noto Emoji · Google
              </a>{' '}
              ·{' '}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                CC BY 4.0
              </a>
            </p>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}
