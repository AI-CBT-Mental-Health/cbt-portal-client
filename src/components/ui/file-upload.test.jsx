import { fireEvent, render, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { FileUpload } from './file-upload'
const upload = vi.hoisted(() => vi.fn(async (file) => ({ publicId: file.name, url: `https://example.org/${file.name}` })))
vi.mock('@/core/uploads/useFileUpload', () => ({ useFileUpload: () => ({ upload, status: 'idle' }) }))
describe('FileUpload batch attachments', () => {
  it('retains every file in a multi-file upload and reports busy state', async () => {
    const onChange = vi.fn()
    const onBusy = vi.fn()
    const { container } = render(<FileUpload onChange={onChange} onBusy={onBusy} />)
    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [new File(['a'], 'guide.docx'), new File(['b'], 'slides.pptx')] } })
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ name: 'guide.docx' }), expect.objectContaining({ name: 'slides.pptx' })])))
    expect(onBusy).toHaveBeenCalledWith(true)
    expect(onBusy).toHaveBeenLastCalledWith(false)
  })
})
