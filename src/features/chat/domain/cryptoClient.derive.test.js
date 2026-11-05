/**
 * @file cryptoClient.derive.test — tính quyết định của key derivation.
 *
 * Bug cố định: `generateKeypair` dùng challenge từ server làm HKDF salt ⇒ cùng
 * mnemonic + passphrase derive ra keypair KHÁC NHAU ở mỗi lần gọi ⇒ khôi phục
 * trên thiết bị mới vô dụng. Salt phải là hằng số.
 */
import { describe, expect, it } from 'vitest'

import { generateKeypair, recoverKeypair, bytesToBase64 } from './cryptoClient.js'

const PASSPHRASE = 'strong passphrase 123'

describe('cryptoClient — deterministic derivation', () => {
  it('recoverKeypair(mnemonic, pass) cho keypair giống hệt generateKeypair(pass)', async () => {
    const generated = await generateKeypair(PASSPHRASE)
    const recovered = await recoverKeypair(generated.mnemonic, PASSPHRASE)

    expect(bytesToBase64(recovered.keys.x25519.publicKey)).toBe(
      bytesToBase64(generated.keys.x25519.publicKey),
    )
    expect(bytesToBase64(recovered.keys.ed25519.publicKey)).toBe(
      bytesToBase64(generated.keys.ed25519.publicKey),
    )
    expect(bytesToBase64(recovered.keys.x25519.privateKey)).toBe(
      bytesToBase64(generated.keys.x25519.privateKey),
    )
    expect(bytesToBase64(recovered.keys.ed25519.privateKey)).toBe(
      bytesToBase64(generated.keys.ed25519.privateKey),
    )
  })

  it('recoverKeypair chạy lại vẫn cho cùng public key (ổn định theo thời gian)', async () => {
    const generated = await generateKeypair(PASSPHRASE)
    const a = await recoverKeypair(generated.mnemonic, PASSPHRASE)
    const b = await recoverKeypair(generated.mnemonic, PASSPHRASE)

    expect(bytesToBase64(a.keys.x25519.publicKey)).toBe(bytesToBase64(b.keys.x25519.publicKey))
    expect(bytesToBase64(a.keys.ed25519.publicKey)).toBe(bytesToBase64(b.keys.ed25519.publicKey))
  })

  it('passphrase khác ⇒ keypair khác', async () => {
    const generated = await generateKeypair(PASSPHRASE)
    const other = await recoverKeypair(generated.mnemonic, 'another passphrase 456')

    expect(bytesToBase64(other.keys.x25519.publicKey)).not.toBe(
      bytesToBase64(generated.keys.x25519.publicKey),
    )
    expect(bytesToBase64(other.keys.ed25519.publicKey)).not.toBe(
      bytesToBase64(generated.keys.ed25519.publicKey),
    )
  })

  it('recoveryHash ổn định cho cùng một mnemonic', async () => {
    const generated = await generateKeypair(PASSPHRASE)
    const recovered = await recoverKeypair(generated.mnemonic, PASSPHRASE)

    expect(bytesToBase64(generated.recoveryHash)).toBe(bytesToBase64(recovered.recoveryHash))
    expect(generated.recoveryHash.length).toBe(32)
  })

  it('recoveryHash đổi khi mnemonic đổi', async () => {
    const a = await generateKeypair(PASSPHRASE)
    const b = await generateKeypair(PASSPHRASE)
    expect(bytesToBase64(a.recoveryHash)).not.toBe(bytesToBase64(b.recoveryHash))
  })

  it('mỗi lần generateKeypair sinh mnemonic khác nhau', async () => {
    const a = await generateKeypair(PASSPHRASE)
    const b = await generateKeypair(PASSPHRASE)
    expect(a.mnemonic).not.toBe(b.mnemonic)
    expect(a.mnemonic.split(' ')).toHaveLength(12)
  })

  it('recoverKeypair từ mnemonic không hợp lệ → throw', async () => {
    await expect(recoverKeypair('not a real mnemonic at all', PASSPHRASE)).rejects.toThrow(
      /Mnemonic không hợp lệ/,
    )
  })
})
