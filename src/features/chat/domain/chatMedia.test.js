import { describe, it, expect } from 'vitest'

import { encodeChatMedia, parseChatMedia } from './chatMedia'

describe('chat media', () => {
  it('round trips stickers and animated GIFs', () => {
    expect(parseChatMedia(encodeChatMedia('1f600', 'gif')).url).toBe(
      'https://fonts.gstatic.com/s/e/notoemoji/latest/1f600/512.gif',
    )
    expect(parseChatMedia(encodeChatMedia('1f600', 'sticker')).kind).toBe('sticker')
  })
  it('rejects unknown identifiers and arbitrary external image URLs', () => {
    expect(
      parseChatMedia(
        JSON.stringify({
          type: 'chat-media',
          version: 1,
          id: 'https://example.com/tracker',
          kind: 'gif',
        }),
      ),
    ).toBeNull()
    expect(parseChatMedia('hello')).toBeNull()
    expect(parseChatMedia('null')).toBeNull()
    expect(() => encodeChatMedia('../tracker', 'gif')).toThrow()
  })
})
