import { entropyToMnemonic, mnemonicToEntropy, validateMnemonic } from '@scure/bip39'
import { wordlist } from '@scure/bip39/wordlists/english.js'

export function recoveryCode(mnemonic) {
  return Array.from(mnemonicToEntropy(mnemonic, wordlist), (byte) =>
    byte.toString(16).padStart(2, '0'),
  )
    .join('')
    .match(/.{8}/g)
    .join('-')
    .toUpperCase()
}

export function parseRecoveryFile(text) {
  if (typeof text !== 'string' || text.length > 4096)
    throw new Error('Tệp khôi phục không hợp lệ hoặc quá lớn.')
  const value = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .trim()
  const code = value.startsWith('CBT-E2E-RECOVERY-V1\n')
    ? value.slice('CBT-E2E-RECOVERY-V1\n'.length).trim()
    : value
  if (/^[a-f0-9]{8}(?:-[a-f0-9]{8}){3}$/i.test(code)) {
    return entropyToMnemonic(
      Uint8Array.from(code.replaceAll('-', '').match(/.{2}/g), (hex) => Number.parseInt(hex, 16)),
      wordlist,
    )
  }
  const phrase = value.toLowerCase().split(/\s+/).join(' ')
  if (phrase.split(' ').length === 12 && validateMnemonic(phrase, wordlist)) return phrase
  throw new Error('Tệp không chứa bộ mã khôi phục hợp lệ.')
}

export function downloadRecoveryFile(mnemonic) {
  const url = URL.createObjectURL(
    new Blob([`CBT-E2E-RECOVERY-V1\n${recoveryCode(mnemonic)}\n`], {
      type: 'text/plain;charset=utf-8',
    }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'mind-e2e-recovery.txt'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
