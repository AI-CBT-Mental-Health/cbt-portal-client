import { CloudUpload, FileText, Image, Video } from 'lucide-react'
import { useEffect, useState } from 'react'

import { MaterialViewer } from './MaterialViewer'

import { Button, Input } from '@/components/ui'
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
        <label
          htmlFor={`submission-files-${exerciseId}`}
          className="group relative flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center text-sm transition-colors hover:border-brand-500 hover:bg-brand-50 focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
        >
          <span className="mb-4 flex items-center gap-2 text-brand-600" aria-hidden="true">
            <FileText size={28} />
            <CloudUpload size={44} />
            <Video size={28} />
            <Image size={28} />
          </span>
          <span className="text-base font-semibold text-brand-700">Nhấn để chọn tệp bài làm</span>
          <span className="mt-2 text-slate-600">
            Video, PDF, Word, PowerPoint, Excel, ảnh hoặc văn bản
          </span>
          <span className="mt-1 text-xs text-slate-500">
            Tối đa 10 tệp · 50 MB mỗi tệp · Có thể chọn nhiều tệp cùng lúc
          </span>
          <Input
            id={`submission-files-${exerciseId}`}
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
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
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
            <Button
              variant="link"
              type="button"
              className="min-w-0 flex-1 cursor-pointer truncate rounded px-2 py-1 text-left font-medium text-brand-700 underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand-600"
              onClick={() => setSelected(file)}
            >
              {file.name}
            </Button>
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
