import { describe, expect, it } from 'vitest'

import { attachmentFromHandout, attachmentToPayload } from './handoutAttachment'

describe('attachmentFromHandout', () => {
  it('returns an empty list when there is no file', () => {
    expect(attachmentFromHandout(null)).toEqual([])
    expect(attachmentFromHandout({ fileUrl: null })).toEqual([])
  })

  it('maps stored columns to a FileUpload item', () => {
    const [item] = attachmentFromHandout({
      fileUrl: 'https://cdn/x.pdf',
      filePublicId: 'handouts/x',
      fileName: 'x.pdf',
      fileSize: 1200,
      fileMime: 'application/pdf',
    })
    expect(item).toEqual({
      id: 'handouts/x',
      name: 'x.pdf',
      url: 'https://cdn/x.pdf',
      publicId: 'handouts/x',
      mime: 'application/pdf',
      size: 1200,
    })
  })

  it('falls back to a default name and the url as id', () => {
    const [item] = attachmentFromHandout({ fileUrl: 'https://cdn/y.docx' })
    expect(item.id).toBe('https://cdn/y.docx')
    expect(item.name).toBe('Tài liệu đính kèm')
    expect(item.size).toBe(0)
  })
})

describe('attachmentToPayload', () => {
  it('clears every column when no file is selected', () => {
    expect(attachmentToPayload([])).toEqual({
      fileUrl: null,
      filePublicId: null,
      fileName: null,
      fileSize: null,
      fileMime: null,
    })
  })

  it('maps an uploaded item and rounds the size', () => {
    expect(
      attachmentToPayload([{ url: 'u', publicId: 'p', name: 'a.xlsx', size: 10.6, mime: 'm' }]),
    ).toEqual({ fileUrl: 'u', filePublicId: 'p', fileName: 'a.xlsx', fileSize: 11, fileMime: 'm' })
  })

  it('nulls non-finite size and missing optional fields', () => {
    expect(attachmentToPayload([{ url: 'u', name: 'a', size: NaN }])).toEqual({
      fileUrl: 'u',
      filePublicId: null,
      fileName: 'a',
      fileSize: null,
      fileMime: null,
    })
  })
})
