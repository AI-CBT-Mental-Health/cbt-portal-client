import { useState } from 'react'

import { parseRecoveryFile } from '../domain/recoveryFile'

import { Button, Input, Label } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import {
  bytesToBase64,
  postRecovery,
  recoverKeypair,
  savePrivateKey,
} from '@/features/chat/domain/cryptoClient'

export function ChatKeyRecoveryFlow({ userId, onDone }) {
  const [recovery, setRecovery] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)

  async function importFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setRecovery('')
    setError(null)
    try {
      if (!file.name.toLowerCase().endsWith('.txt') || file.size > 4096)
        throw new Error('Chọn tệp .txt tối đa 4 KB.')
      const phrase = parseRecoveryFile(await file.text())
      setRecovery(phrase)
    } catch (err) {
      setError(err.message || 'Không đọc được tệp khôi phục.')
    }
  }

  async function handleSubmit() {
    setError(null)
    setSubmitting(true)
    try {
      const phrase = parseRecoveryFile(recovery)
      const { recoveryHash, keys } = await recoverKeypair(phrase, passphrase)
      const { keyId } = await postRecovery(apiFetch, {
        publicKey: bytesToBase64(keys.x25519.publicKey),
        recoveryHash: bytesToBase64(recoveryHash),
      })
      await savePrivateKey(userId, keys, keyId, passphrase)
      setRecovery('')
      setPassphrase('')
      setDone(true)
      onDone?.()
    } catch (err) {
      setError(err.message || 'Khôi phục thất bại. Kiểm tra bộ mã và PIN ban đầu.')
    } finally {
      setSubmitting(false)
    }
  }

  if (done)
    return (
      <p role="status" data-testid="chat-key-recovery-done">
        Khóa đã được khôi phục. Bạn có thể tiếp tục trò chuyện.
      </p>
    )

  return (
    <div className="space-y-4" data-testid="chat-key-recovery-flow">
      <p className="text-sm text-slate-600">
        Tải tệp khôi phục đã lưu và nhập PIN ban đầu. Tệp chỉ được đọc trên trình duyệt của bạn.
      </p>
      <div className="space-y-2">
        <Label htmlFor="chat-recovery-file">Tệp bộ mã khôi phục (.txt)</Label>
        <Input
          id="chat-recovery-file"
          type="file"
          accept=".txt,text/plain"
          onChange={importFile}
          disabled={submitting}
          className="h-auto cursor-pointer p-2 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-solid file:border-slate-300 file:bg-slate-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-100"
        />
        {recovery && (
          <p role="status" className="text-sm text-emerald-700">
            Đã nhận bộ mã khôi phục.
          </p>
        )}
      </div>
      <details>
        <summary className="cursor-pointer text-sm font-medium">
          Nhập bộ mã thủ công hoặc dùng 12 từ cũ
        </summary>
        <Label htmlFor="chat-recovery-code" className="mt-2 block">
          Bộ mã khôi phục
        </Label>
        <Input
          id="chat-recovery-code"
          value={recovery}
          onChange={(event) => setRecovery(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          disabled={submitting}
        />
      </details>
      <div className="space-y-2">
        <Label htmlFor="chat-recover-pass">PIN 6 số hoặc mật khẩu cũ</Label>
        <Input
          id="chat-recover-pass"
          type="password"
          value={passphrase}
          onChange={(event) => setPassphrase(event.target.value)}
          autoComplete="current-password"
          disabled={submitting}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
      <Button
        onClick={handleSubmit}
        disabled={submitting || !recovery || !passphrase}
        data-testid="chat-key-recovery-submit"
      >
        {submitting ? 'Đang khôi phục…' : 'Khôi phục khóa'}
      </Button>
    </div>
  )
}
