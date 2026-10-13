/**
 * @file uploadMeta.test.js — unit test metadata tài liệu đính kèm (P2.1).
 *
 * `uploadDb.js` không test được ở node vì cần IndexedDB thật; phần còn lại
 * (metadata, validate, format) là logic thuần nằm ở đây và trong file-upload.
 */

import { beforeEach, describe, expect, it } from 'vitest'

import { makeUploadId } from '@/core/storage/uploadDb'
import {
  addUploadMeta,
  clearUploadMeta,
  formatFileSize,
  getUploadMeta,
  listUploads,
  removeUploadMeta,
} from '@/core/storage/uploadMeta'

const FILE = { name: 'slide-buoi-1.pptx', type: '', size: 1234 }

beforeEach(() => {
  localStorage.clear()
})

describe('makeUploadId', () => {
  it('sinh id duy nhất cho 2 lần gọi liên tiếp', () => {
    expect(makeUploadId(FILE)).not.toBe(makeUploadId(FILE))
  })

  it('giữ lại phần mở rộng của tên file', () => {
    expect(makeUploadId(FILE)).toMatch(/\.pptx$/)
  })

  it('làm sạch ký tự lạ trong tên', () => {
    const id = makeUploadId({ name: 'báo cáo #1 (final).pdf', size: 1 })
    expect(id).not.toMatch(/[#() ]/)
  })
})

describe('addUploadMeta', () => {
  it('lưu rồi đọc lại được', () => {
    const meta = { id: 'up-1', name: 'a.pdf', mime: 'application/pdf', size: 10, createdAt: 'x' }
    addUploadMeta(meta)
    expect(getUploadMeta('up-1')).toEqual(meta)
  })

  it('ghi đè khi trùng id thay vì tạo bản trùng', () => {
    addUploadMeta({ id: 'up-1', name: 'a.pdf', size: 1 })
    addUploadMeta({ id: 'up-1', name: 'b.pdf', size: 2 })
    expect(listUploads()).toHaveLength(1)
    expect(getUploadMeta('up-1').name).toBe('b.pdf')
  })
})

describe('listUploads', () => {
  beforeEach(() => {
    addUploadMeta({ id: '1', name: 'a', scope: 'session', scopeId: 'cur-1-1' })
    addUploadMeta({ id: '2', name: 'b', scope: 'session', scopeId: 'cur-1-2' })
    addUploadMeta({ id: '3', name: 'c', scope: 'profile', scopeId: 't-001' })
  })

  it('lọc theo scope', () => {
    expect(listUploads('profile')).toHaveLength(1)
  })

  it('lọc theo scope + scopeId — 2 buổi khác nhau không đè lên nhau', () => {
    expect(listUploads('session', 'cur-1-1').map((m) => m.id)).toEqual(['1'])
    expect(listUploads('session', 'cur-1-2').map((m) => m.id)).toEqual(['2'])
  })

  it('trả về tất cả khi không truyền scope', () => {
    expect(listUploads()).toHaveLength(3)
  })
})

describe('removeUploadMeta / clearUploadMeta', () => {
  it('xoá đúng 1 mục', () => {
    addUploadMeta({ id: '1', name: 'a' })
    addUploadMeta({ id: '2', name: 'b' })
    removeUploadMeta('1')
    expect(listUploads().map((m) => m.id)).toEqual(['2'])
  })

  it('clear xoá sạch', () => {
    addUploadMeta({ id: '1', name: 'a' })
    clearUploadMeta()
    expect(listUploads()).toEqual([])
  })
})

describe('formatFileSize', () => {
  it('định dạng theo đơn vị', () => {
    expect(formatFileSize(0)).toBe('0 B')
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(1024)).toBe('1.0 KB')
    expect(formatFileSize(1536)).toBe('1.5 KB')
    expect(formatFileSize(1024 * 1024)).toBe('1.0 MB')
  })

  it('không vỡ với giá trị rác', () => {
    expect(formatFileSize(undefined)).toBe('0 B')
  })
})
