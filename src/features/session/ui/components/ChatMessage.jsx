import dayjs from 'dayjs'

import { cn } from '@/lib/utils'

/**
 * Render 1 message trong chat session.
 * @param {Object} props
 * @param {import('../../domain/session').Message} props.message
 */
export function ChatMessage({ message }) {
  const isUser = message.author === 'user'
  const isAi = message.author === 'ai'

  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[75%] rounded-lg px-4 py-2 text-sm shadow-sm',
          isUser && 'bg-primary text-primary-foreground',
          isAi && 'bg-accent text-accent-foreground border',
          !isUser && !isAi && 'bg-muted',
        )}
      >
        <div className="mb-1 text-xs opacity-70">
          {message.author === 'ai' ? 'AI' : message.author} •{' '}
          {dayjs(message.createdAt).format('HH:mm')}
        </div>
        <div className="whitespace-pre-wrap">{message.content}</div>
      </div>
    </div>
  )
}
