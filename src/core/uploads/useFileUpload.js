/**
 * useFileUpload — React hook cho upload 1 file lên Cloudinary.
 *
 * State machine:
 *   idle → uploading (progress 0-100) → success | error
 *
 * Caller nhận về `{ upload, reset }` + state `{ status, progress, error, result }`.
 * Mỗi lần upload mới, state reset về uploading (KHÔNG clear result cũ cho
 * đến khi upload mới hoàn tất — caller tự quyết định render theo `result`).
 */
import { useCallback, useRef, useState } from 'react'

import { uploadImage, uploadFile } from './uploadApi'

export function useFileUpload() {
  const [state, setState] = useState({
    status: 'idle', // 'idle' | 'uploading' | 'success' | 'error'
    progress: 0,
    error: null,
    result: null,
  })
  const xhrRef = useRef(null)

  /**
   * Upload 1 file. Trả về Promise để caller có thể await/chain.
   * @param {File} file
   * @param {object} [options]
   * @param {'avatars'|'content'|'handouts'|'quiz'|'misc'} [options.scope]
   * @param {string} [options.publicId]
   * @param {'image'|'file'} [options.kind='image'] - chọn endpoint
   */
  const upload = useCallback(async (file, options = {}) => {
    setState({ status: 'uploading', progress: 0, error: null, result: null })

    const uploadFn = options.kind === 'file' ? uploadFile : uploadImage

    try {
      const result = await uploadFn(file, {
        scope: options.scope,
        publicId: options.publicId,
        onProgress: (progress) => {
          setState((prev) => ({ ...prev, progress }))
        },
      })
      setState({ status: 'success', progress: 100, error: null, result })
      return result
    } catch (error) {
      setState({
        status: 'error',
        progress: 0,
        error: error instanceof Error ? error : new Error(String(error)),
        result: null,
      })
      throw error
    }
  }, [])

  const reset = useCallback(() => {
    if (xhrRef.current) {
      xhrRef.current.abort()
      xhrRef.current = null
    }
    setState({ status: 'idle', progress: 0, error: null, result: null })
  }, [])

  return {
    upload,
    reset,
    ...state,
  }
}
