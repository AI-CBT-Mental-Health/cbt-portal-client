import { describe, it, expect } from 'vitest'

import { generateKeypair, recoverKeypair, bytesToBase64 } from './cryptoClient'
import { recoveryCode, parseRecoveryFile } from './recoveryFile'

describe('PIN and recovery file', () => {
  it('round trips recovery characters and rejects invalid files', () => {
    const phrase =
      'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
    expect(parseRecoveryFile(`CBT-E2E-RECOVERY-V1\n${recoveryCode(phrase)}\n`)).toBe(phrase)
    expect(parseRecoveryFile(phrase)).toBe(phrase)
    expect(() => parseRecoveryFile('invalid')).toThrow()
    expect(() => parseRecoveryFile('a'.repeat(4097))).toThrow()
  })
  it('uses independent keys for accounts sharing a six digit PIN and restores the exact key', async () => {
    const a = await generateKeypair('012345')
    const b = await generateKeypair('012345')
    expect(bytesToBase64(a.keys.x25519.publicKey)).not.toBe(bytesToBase64(b.keys.x25519.publicKey))
    const restored = await recoverKeypair(parseRecoveryFile(recoveryCode(a.mnemonic)), '012345')
    expect(bytesToBase64(restored.keys.x25519.publicKey)).toBe(
      bytesToBase64(a.keys.x25519.publicKey),
    )
    await expect(generateKeypair('12345')).rejects.toThrow()
    await expect(generateKeypair('abcdef')).rejects.toThrow()
  })
})
