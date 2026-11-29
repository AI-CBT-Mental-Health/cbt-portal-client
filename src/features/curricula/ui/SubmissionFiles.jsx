import { useEffect, useState } from 'react'

import { MaterialViewer } from './MaterialViewer'

import { Button } from '@/components/ui'
import { httpClient } from '@/core/http/httpClient'

export function PrivateFileViewer({ exerciseId, file, onPosition }) {
  const [source, setSource] = useState(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let active = true
    let objectUrl
    httpClient
      .get(`/exercises/${encodeURIComponent(exerciseId)}/files/${encodeURIComponent(file.id)}`, {
        responseType: 'blob',
      })
      .then((blob) => {
        if (!active) return
        objectUrl = URL.createObjectURL(blob)
        setSource(objectUrl)
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [exerciseId, file.id])
  if (error) return <p role="alert">Không tải được tệp hoặc bạn không có quyền xem.</p>
  if (!source) return <p role="status">Đang tải tệp riêng tư…</p>
  return (
    <MaterialViewer
      material={{ ...file, url: source }}
      onProgress={onPosition ? (position) => onPosition(position) : undefined}
    />
  )
}

export function SubmissionFiles({ exerciseId, files, onChange, readOnly, onBusy }) {
  const [jobs, setJobs] = useState([])
  const [batchUploading, setBatchUploading] = useState(false)
  useEffect(() => {
    onBusy?.(batchUploading || jobs.length > 0)
  }, [batchUploading, jobs, onBusy])
  const [selected, setSelected] = useState(null)
  async function upload(file) {
    const key = `${file.name}-${file.size}-${file.lastModified}`
    if (file.size > 50 * 1024 * 1024) {
      setJobs((rows) => [
        ...rows.filter((j) => j.key !== key),
        { key, file, error: 'Tệp vượt quá 50MB.' },
      ])
      return
    }
    setJobs((rows) => [...rows.filter((j) => j.key !== key), { key, file, progress: 0 }])
    try {
      const body = new FormData()
      body.append('file', file)
      const saved = await httpClient.post(
        `/exercises/${encodeURIComponent(exerciseId)}/files`,
        body,
        {
          headers: { 'Content-Type': undefined },
          onUploadProgress: (event) =>
            setJobs((rows) =>
              rows.map((j) =>
                j.key === key
                  ? {
                      ...j,
                      progress: Math.round((event.loaded / (event.total || file.size)) * 100),
                    }
                  : j,
              ),
            ),
        },
      )
      onChange((rows) => [...rows, saved])
      setJobs((rows) => rows.filter((j) => j.key !== key))
    } catch (error) {
      setJobs((rows) =>
        rows.map((j) =>
          j.key === key ? { ...j, error: error.message || 'Không tải được tệp.' } : j,
        ),
      )
    }
  }
  return (
    <div className="space-y-3">
      <h4 className="font-medium">Tệp bài làm ({files.length}/10)</h4>
      {!readOnly && (
        <label className="block rounded-xl border border-dashed border-slate-300 p-4 text-sm">
          Thêm video, PDF, Word, PowerPoint, Excel, ảnh hoặc văn bản · tối đa 50MB/tệp
          <input
            aria-label="Tải tệp bài làm"
            type="file"
            accept=".pdf,.docx,.pptx,.xlsx,.mp4,.webm,.jpg,.jpeg,.png,.txt"
            disabled={
              files.length + jobs.length >= 10 || batchUploading || jobs.some((j) => !j.error)
            }
            onChange={async (event) => {
              const input = event.currentTarget
              const picked = Array.from(input.files || []).slice(0, 10 - files.length - jobs.length)
              setBatchUploading(true)
              try {
                for (const file of picked) await upload(file)
              } finally {
                setBatchUploading(false)
                input.value = ''
              }
            }}
            multiple
            className="mt-2 block w-full"
          />
        </label>
      )}
      {jobs.map((job) => (
        <div key={job.key} role={job.error ? 'alert' : 'status'} className="text-sm">
          {job.file.name} · {job.error || `${job.progress}%`}
          {job.error && (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={batchUploading || jobs.some((j) => !j.error)}
                onClick={() => upload(job.file)}
              >
                Thử lại
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setJobs((rows) => rows.filter((row) => row.key !== job.key))}
              >
                Bỏ tệp lỗi
              </Button>
            </>
          )}
        </div>
      ))}
      <ul className="space-y-2">
        {files.map((file) => (
          <li key={file.id} className="flex items-center gap-2 rounded-lg bg-slate-50 p-3">
            <button
              type="button"
              className="min-w-0 flex-1 truncate text-left text-brand-700"
              onClick={() => setSelected(file)}
            >
              {file.name}
            </button>
            {!readOnly && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onChange((rows) => rows.filter((f) => f.id !== file.id))}
              >
                Bỏ khỏi bài
              </Button>
            )}
          </li>
        ))}
      </ul>
      {selected && (
        <div className="space-y-2">
          <Button variant="outline" onClick={() => setSelected(null)}>
            Đóng xem trước
          </Button>
          <PrivateFileViewer key={selected.id} exerciseId={exerciseId} file={selected} />
        </div>
      )}
    </div>
  )
}
