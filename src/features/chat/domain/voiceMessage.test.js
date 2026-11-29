import { describe, expect, it } from 'vitest'
import { webcrypto } from 'node:crypto'
import { encryptVoice, decryptVoice, parseVoiceMessage, encodeVoiceMessage } from './voiceMessage'

describe('voice message payload', () => {
  it('encrypts the audio and recovers only with its key', async () => {
    const source = new Uint8Array([1, 2, 3, 4])
    const result = await encryptVoice(source, webcrypto)
    expect(new Uint8Array(result.content)).not.toEqual(source)
    expect(
      new Uint8Array(await decryptVoice(result.content, result.key, result.iv, webcrypto)),
    ).toEqual(source)
    await expect(
      decryptVoice(result.content, result.key, '00'.repeat(12), webcrypto),
    ).rejects.toThrow()
  })
  it('round trips a versioned recording descriptor', () => {
    const voice = {
      id: '11111111-1111-4111-8111-111111111111',
      mime: 'audio/webm',
      duration: 12,
      key: 'ab'.repeat(32),
      iv: 'cd'.repeat(12),
    }
    expect(parseVoiceMessage(encodeVoiceMessage(voice))).toEqual(voice)
  })
  it.each([
    'hello',
    '{invalid',
    JSON.stringify({ type: 'voice', version: 1, id: '../../bad', mime: 'text/html' }),
    JSON.stringify({
      type: 'voice',
      version: 1,
      id: '11111111-1111-4111-8111-111111111111',
      mime: 'audio/webm',
      duration: 3,
      key: 'bad',
      iv: 'bad',
    }),
  ])('rejects malformed or regular text: %s', (body) => {
    expect(parseVoiceMessage(body)).toBeNull()
  })
})
