/**
 * @file downloadUpload — tải 1 file đã upload về máy người dùng.
 *
 * Tách ra vì cần dùng ở 3 nơi (component upload, danh sách read-only, drawer
 * xem trước) và mỗi bản sao sẽ lặp lại đoạn `createObjectURL` + `revokeObjectURL`
 * — dễ quên revoke nên rò rỉ bộ nhớ.
 *
 * @param {string} id - upload id
 * @param {string} name - tên file khi tải về
 * @returns {Promise<boolean>} true nếu tải được
 */
import { getObjectUrl } from './uploadDb'

export async function downloadUpload(id, name) {
  const url = await getObjectUrl(id)
  if (!url) return false
  const a = document.createElement('a')
  a.href = url
  a.download = name || 'tai-lieu'
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Thu hồi sau khi trình duyệt đã bắt đầu tải — nếu revoke ngay lập tức thì
  // Safari huỷ luôn download.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
