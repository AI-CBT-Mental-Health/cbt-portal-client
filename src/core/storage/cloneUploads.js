/**
 * @file cloneUploads — sao chép tài liệu từ khoá của admin sang khoá của therapist.
 *
 * VÌ SAO CẦN HÀM NÀY:
 * `FileUpload` khoá file theo `scope` + `scopeId`. Tài liệu mẫu do admin
 * tải lên nằm ở `scope='template'`, `scopeId='<curriculumId>'`. Nếu chỉ để
 * therapist xem danh sách đó thì 2 vấn đề:
 *   1. Xoá 1 tài liệu trong khoá mình sẽ xoá luôn bản gốc của admin.
 *   2. Tên file trong khoá chung gây rối khi soạn curriculum của riêng mình.
 * Nên lúc clone curriculum, ta nhân bản cả metadata lẫn blob, đổi `scopeId`
 * sang id khoá mới. Bản gốc của admin giữ nguyên.
 *
 * File nhị phân đọc/ghi qua `uploadDb` (IndexedDB), metadata qua
 * `uploadMeta` (localStorage) — 2 lớp tách bạch sẵn có.
 *
 * Pure-ish: không import React. Hàm bất đồng bộ vì đụng IndexedDB.
 */

import { copyFile } from '@/core/storage/uploadDb'
import { addUploadMeta, listUploads } from '@/core/storage/uploadMeta'

/**
 * @param {string} sourceScope - scope gốc, ví dụ 'template'
 * @param {string} sourceScopeId - id kho gốc, ví dụ curriculumId
 * @param {string} targetScope - scope đích, ví dụ 'course'
 * @param {string} targetScopeId - id khoá đích
 * @returns {Promise<{cloned: number, failed: number}>}
 */
export async function cloneUploads(sourceScope, sourceScopeId, targetScope, targetScopeId) {
  const sources = listUploads(sourceScope, sourceScopeId)
  if (sources.length === 0) return { cloned: 0, failed: 0 }

  let cloned = 0
  let failed = 0
  const stamp = Date.now().toString(36)

  for (const [index, meta] of sources.entries()) {
    // Id mới gắn stamp để không đụng bản gốc và không trùng giữa các lần clone.
    const newId = `${meta.id}-clone-${stamp}-${index}`
    const blob = await copyFile(meta.id, newId)
    if (!blob) {
      failed += 1
      continue
    }
    addUploadMeta({
      ...meta,
      id: newId,
      scope: targetScope,
      scopeId: targetScopeId,
      // Lưu lại nguồn để UI có thể ghi "sao chép từ mẫu của quản trị viên".
      clonedFrom: meta.id,
      clonedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    })
    cloned += 1
  }

  return { cloned, failed }
}
