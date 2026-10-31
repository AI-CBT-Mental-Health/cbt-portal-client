/**
 * @file Mapping between a handout's flat attachment columns and the item shape
 * used by `FileUpload`.
 */

/**
 * Map the stored attachment columns to the item list `FileUpload` expects.
 * Returns an empty list when the handout has no attachment.
 */
export function attachmentFromHandout(handout) {
  if (!handout?.fileUrl) return []
  return [
    {
      id: handout.filePublicId || handout.fileUrl,
      name: handout.fileName || 'Tài liệu đính kèm',
      url: handout.fileUrl,
      publicId: handout.filePublicId || undefined,
      mime: handout.fileMime || '',
      size: handout.fileSize ?? 0,
    },
  ]
}

/** Map the (single) uploaded item back to the API's flat file columns. */
export function attachmentToPayload(items) {
  const file = items[0]
  if (!file) {
    return { fileUrl: null, filePublicId: null, fileName: null, fileSize: null, fileMime: null }
  }
  return {
    fileUrl: file.url,
    filePublicId: file.publicId || null,
    fileName: file.name,
    fileSize: Number.isFinite(file.size) ? Math.round(file.size) : null,
    fileMime: file.mime || null,
  }
}
