const MIME = /^audio\/(webm|ogg|mp4)(;.*)?$/
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
const bytes = (value) => Uint8Array.from(value.match(/../g), (part) => parseInt(part, 16))

export function encodeVoiceMessage(voice) {
  return JSON.stringify({ type: 'voice', version: 1, ...voice })
}

export function parseVoiceMessage(body) {
  try {
    const { type, version, id, mime, duration, key, iv } = JSON.parse(body)
    if (type !== 'voice' || version !== 1 || !/^[a-f0-9-]{36}$/i.test(id) || !MIME.test(mime))
      return null
    if (!Number.isFinite(duration) || duration < 0 || duration > 300) return null
    if (!/^[a-f0-9]{64}$/.test(key) || !/^[a-f0-9]{24}$/.test(iv)) return null
    return { id, mime, duration, key, iv }
  } catch {
    return null
  }
}

export async function encryptVoice(content, cryptoApi = globalThis.crypto) {
  const key = await cryptoApi.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ])
  const iv = cryptoApi.getRandomValues(new Uint8Array(12))
  return {
    content: await cryptoApi.subtle.encrypt({ name: 'AES-GCM', iv }, key, content),
    key: hex(new Uint8Array(await cryptoApi.subtle.exportKey('raw', key))),
    iv: hex(iv),
  }
}

export async function decryptVoice(content, keyHex, ivHex, cryptoApi = globalThis.crypto) {
  const key = await cryptoApi.subtle.importKey('raw', bytes(keyHex), 'AES-GCM', false, ['decrypt'])
  return cryptoApi.subtle.decrypt({ name: 'AES-GCM', iv: bytes(ivHex) }, key, content)
}
