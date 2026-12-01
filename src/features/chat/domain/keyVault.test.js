/**
 * @file keyVault.test — encrypted-at-rest vault cho E2E private keys.
 *
 * Dùng storage seam (`__setStorageForTest`) với stub in-memory để không cần
 * fake-indexeddb (không có trong devDependencies).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import {
  __resetUnlockedForTest,
  __setStorageForTest,
  createVault,
  getVaultRecord,
  hasVault,
  isVaultUnlocked,
  lockVault,
  migrateLegacyVault,
  registerLegacyVaultId,
  unlockVault,
} from './keyVault.js'

const PASSPHRASE = 'correct horse battery'
const USER_ID = 'counselor-1'

/** base64 helper (browser semantics, không phụ thuộc Buffer). */
function toBase64(bytes) {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

/** Stub in-memory cho IndexedDB store `keys`. */
function makeMemoryStorage() {
  const map = new Map()
  return {
    map,
    get: async (userId) => map.get(userId) ?? null,
    put: async (userId, record) => {
      map.set(userId, { ...record })
    },
    delete: async (userId) => {
      map.delete(userId)
    },
    list: async () => [...map.keys()],
  }
}

function makeKeys() {
  return {
    x25519Private: new Uint8Array(32).fill(1),
    x25519Public: new Uint8Array(32).fill(2),
    ed25519Private: new Uint8Array(32).fill(3),
    ed25519Public: new Uint8Array(32).fill(4),
  }
}

let storage

beforeEach(() => {
  storage = makeMemoryStorage()
  __setStorageForTest(storage)
  __resetUnlockedForTest()
})

afterEach(() => {
  __setStorageForTest(null)
  __resetUnlockedForTest()
})

describe('keyVault — wrap / unlock round trip', () => {
  it('unlocks the original encrypted vault after the user ID changes to UUID v7', async () => {
    await createVault({
      userId: USER_ID,
      keyId: 'old-key',
      keys: makeKeys(),
      passphrase: PASSPHRASE,
    })
    const migratedId = '019b76da-a800-7123-8123-123456789abc'
    registerLegacyVaultId(migratedId, USER_ID)
    const record = await getVaultRecord(USER_ID)
    delete record.device
    await storage.put(USER_ID, record)
    __resetUnlockedForTest()
    await unlockVault(migratedId, PASSPHRASE)
    expect(isVaultUnlocked(migratedId)).toBe(true)
  })
  it('restores a trusted browser after reload without storing PIN or raw private keys', async () => {
    await createVault({
      userId: USER_ID,
      keyId: 'trusted-key',
      keys: makeKeys(),
      passphrase: '012345',
    })
    const record = await getVaultRecord(USER_ID)
    expect(record.device.key.extractable).toBe(false)
    await storage.put(USER_ID, structuredClone(record))
    expect(record.passphrase).toBeUndefined()
    expect(record.x25519Private).toBeUndefined()
    __resetUnlockedForTest()
    expect(await hasVault(USER_ID)).toBe(true)
    expect(isVaultUnlocked(USER_ID)).toBe(true)
    expect(await hasVault('other-user')).toBe(false)
    expect(isVaultUnlocked('other-user')).toBe(false)
    lockVault(USER_ID)
    expect(isVaultUnlocked(USER_ID)).toBe(false)
    await hasVault(USER_ID)
    expect(isVaultUnlocked(USER_ID)).toBe(true)
  })

  it('requires manual unlock on a browser without trusted device material', async () => {
    await createVault({
      userId: USER_ID,
      keyId: 'new-device',
      keys: makeKeys(),
      passphrase: '012345',
    })
    const record = await getVaultRecord(USER_ID)
    delete record.device
    await storage.put(USER_ID, record)
    __resetUnlockedForTest()
    await hasVault(USER_ID)
    expect(isVaultUnlocked(USER_ID)).toBe(false)
    await unlockVault(USER_ID, '012345')
    __resetUnlockedForTest()
    await hasVault(USER_ID)
    expect(isVaultUnlocked(USER_ID)).toBe(true)
  })
  it('wraps and unlocks a vault with a six digit PIN', async () => {
    await createVault({ userId: USER_ID, keyId: 'pin-key', keys: makeKeys(), passphrase: '012345' })
    lockVault(USER_ID)
    await expect(unlockVault(USER_ID, '999999')).rejects.toThrow()
    await unlockVault(USER_ID, '012345')
    expect(isVaultUnlocked(USER_ID)).toBe(true)
  })
  it('tạo vault với record đúng shape và KHÔNG lưu plaintext', async () => {
    const record = await createVault({
      userId: USER_ID,
      keyId: 'key-1',
      keys: makeKeys(),
      passphrase: PASSPHRASE,
    })

    expect(record.version).toBe(2)
    expect(record.userId).toBe(USER_ID)
    expect(record.keyId).toBe('key-1')
    expect(record.kdf.name).toBe('PBKDF2-SHA256')
    expect(record.kdf.iterations).toBe(310000)
    expect(typeof record.kdf.salt).toBe('string')
    expect(record.wrap.alg).toBe('AES-GCM')
    expect(typeof record.wrap.iv).toBe('string')
    expect(typeof record.wrap.ct).toBe('string')
    expect(typeof record.public.x25519).toBe('string')
    expect(typeof record.public.ed25519).toBe('string')

    // Không field plaintext nào được persist.
    const stored = await getVaultRecord(USER_ID)
    expect(stored.x25519Private).toBeUndefined()
    expect(stored.ed25519Private).toBeUndefined()
    expect(JSON.stringify(stored)).not.toContain('x25519Private')
  })

  it('unlock sau create trả đúng private key bytes', async () => {
    const keys = makeKeys()
    await createVault({ userId: USER_ID, keyId: 'key-1', keys, passphrase: PASSPHRASE })

    const unlocked = await unlockVault(USER_ID, PASSPHRASE)
    expect(Array.from(unlocked.x25519Private)).toEqual(Array.from(keys.x25519Private))
    expect(Array.from(unlocked.ed25519Private)).toEqual(Array.from(keys.ed25519Private))
    expect(isVaultUnlocked(USER_ID)).toBe(true)
  })

  it('unlock lại sau khi lock trả cùng key', async () => {
    await createVault({
      userId: USER_ID,
      keyId: 'key-1',
      keys: makeKeys(),
      passphrase: PASSPHRASE,
    })
    lockVault(USER_ID)
    expect(isVaultUnlocked(USER_ID)).toBe(false)

    const unlocked = await unlockVault(USER_ID, PASSPHRASE)
    expect(Array.from(unlocked.x25519Private)).toEqual(Array.from(makeKeys().x25519Private))
  })

  it('hasVault true sau create, false với user khác', async () => {
    await createVault({
      userId: USER_ID,
      keyId: 'key-1',
      keys: makeKeys(),
      passphrase: PASSPHRASE,
    })
    expect(await hasVault(USER_ID)).toBe(true)
    expect(await hasVault('someone-else')).toBe(false)
  })
})

describe('keyVault — sai passphrase', () => {
  it('throw Error với code WRONG_PASSPHRASE và không trả key nào', async () => {
    await createVault({
      userId: USER_ID,
      keyId: 'key-1',
      keys: makeKeys(),
      passphrase: PASSPHRASE,
    })
    lockVault(USER_ID)

    let caught = null
    try {
      await unlockVault(USER_ID, 'wrong passphrase!!')
    } catch (error) {
      caught = error
    }

    expect(caught).toBeInstanceOf(Error)
    expect(caught.code).toBe('WRONG_PASSPHRASE')
    expect(isVaultUnlocked(USER_ID)).toBe(false)
    expect(caught.x25519Private).toBeUndefined()
    expect(caught.ed25519Private).toBeUndefined()
  })
})

describe('keyVault — AAD / userId', () => {
  it('record của user khác không unlock được bằng AAD của user này', async () => {
    await createVault({
      userId: USER_ID,
      keyId: 'key-1',
      keys: makeKeys(),
      passphrase: PASSPHRASE,
    })

    // Giả lập attacker đọc được record của user A nhưng thử unlock bằng
    // userId của user B (AAD sai) → phải fail.
    const record = await getVaultRecord(USER_ID)
    storage.map.set('counselor-2', { ...record, userId: 'counselor-2' })

    await expect(unlockVault('counselor-2', PASSPHRASE)).rejects.toMatchObject({
      code: 'WRONG_PASSPHRASE',
    })
    expect(isVaultUnlocked('counselor-2')).toBe(false)
  })

  it('unlock với userId khác record hiện có → fail', async () => {
    await createVault({
      userId: USER_ID,
      keyId: 'key-1',
      keys: makeKeys(),
      passphrase: PASSPHRASE,
    })
    const record = await getVaultRecord(USER_ID)
    // Record vẫn mang userId gốc nhưng được lưu dưới khoá khác.
    storage.map.set('counselor-3', record)

    await expect(unlockVault('counselor-3', PASSPHRASE)).rejects.toMatchObject({
      code: 'WRONG_PASSPHRASE',
    })
  })
})

describe('keyVault — migrate legacy v1 plaintext', () => {
  it('migrate bản ghi plaintext sang v2 và xoá field plaintext', async () => {
    const legacy = {
      userId: USER_ID,
      keyId: 'legacy-key',
      x25519Private: toBase64(new Uint8Array(32).fill(7)),
      x25519Public: toBase64(new Uint8Array(32).fill(8)),
      ed25519Private: toBase64(new Uint8Array(32).fill(9)),
      ed25519Public: toBase64(new Uint8Array(32).fill(10)),
      createdAt: '2024-01-01T00:00:00.000Z',
    }
    storage.map.set(USER_ID, legacy)

    const migrated = await migrateLegacyVault(USER_ID, PASSPHRASE)

    expect(migrated.version).toBe(2)
    expect(migrated.keyId).toBe('legacy-key')
    expect(migrated.wrap.ct).toBeTruthy()
    expect(migrated.x25519Private).toBeUndefined()
    expect(migrated.ed25519Private).toBeUndefined()

    const stored = await getVaultRecord(USER_ID)
    expect(stored.x25519Private).toBeUndefined()
    expect(stored.ed25519Private).toBeUndefined()
    expect(stored.version).toBe(2)

    // Vault sau migrate unlock được và giữ đúng key bytes cũ.
    const unlocked = await unlockVault(USER_ID, PASSPHRASE)
    expect(Array.from(unlocked.x25519Private)).toEqual(new Array(32).fill(7))
    expect(Array.from(unlocked.ed25519Private)).toEqual(new Array(32).fill(9))
  })

  it('migrate là idempotent — gọi lần 2 trả về record v2', async () => {
    storage.map.set(USER_ID, {
      userId: USER_ID,
      keyId: 'legacy-key',
      x25519Private: toBase64(new Uint8Array(32).fill(7)),
      x25519Public: toBase64(new Uint8Array(32).fill(8)),
      ed25519Private: toBase64(new Uint8Array(32).fill(9)),
      ed25519Public: toBase64(new Uint8Array(32).fill(10)),
      createdAt: '2024-01-01T00:00:00.000Z',
    })
    const first = await migrateLegacyVault(USER_ID, PASSPHRASE)
    const second = await migrateLegacyVault(USER_ID, PASSPHRASE)
    expect(second.version).toBe(2)
    expect(second.wrap.ct).toBe(first.wrap.ct)
  })
})
