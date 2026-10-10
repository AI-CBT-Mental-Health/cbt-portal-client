/**
 * Cloudinary URL helpers — chuẩn hoá mọi URL ảnh từ DB ra thành delivery URL.
 *
 * 3 trường hợp cần xử lý:
 * 1. URL đầy đủ (Cloudinary hoặc external) → giữ nguyên
 * 2. Legacy path `/assets/...` → giữ nguyên (Vite serve public/)
 * 3. PublicId thuần (vd `avatars/abc-ts-ha`) → build delivery URL
 *
 * Helper này dùng ở TẤT CẢ chỗ render `<img src={c.avatar} />`. Mục đích:
 * - Tự động thêm transformation `f_auto,q_auto` (giảm bandwidth)
 * - Support resize theo viewport (qua options `w`, `h`)
 * - 1 chỗ duy nhất để thay đổi CDN, không phải grep toàn project
 */
import { cloudinaryCloudName } from '../config/env'

/** Build delivery URL cho 1 publicId với transformation tuỳ chọn. */
function buildCloudinaryUrl(publicId, transforms = []) {
  const base = `https://res.cloudinary.com/${cloudinaryCloudName}/image/upload`
  const transformSegment = transforms.length > 0 ? `/${transforms.join(',')}` : ''
  return `${base}${transformSegment}/${publicId}`
}

/**
 * Chuẩn hoá URL ảnh đầu vào (từ DB) thành delivery URL tối ưu.
 *
 * @param {string|null|undefined} value - URL/publicId từ API
 * @param {object} [options]
 * @param {number} [options.w] - width (px)
 * @param {number} [options.h] - height (px)
 * @param {'fill'|'fit'|'limit'} [options.crop] - crop mode
 * @param {string} [options.gravity] - gravity ('face', 'auto', ...)
 * @param {string} [options.quality] - 'auto' | 1-100
 * @param {string} [options.format] - 'auto' | 'webp' | 'jpg' | ...
 * @returns {string|null} URL hoặc null nếu input rỗng
 */
export function toCdnUrl(value, options = {}) {
  if (value == null || value === '') return null
  if (typeof value !== 'string') return null

  // 1. URL Cloudinary (https://res.cloudinary.com/<cloud>/image/upload/...)
  //    — strip transformation/version segment nếu có, rồi build lại URL với
  //    transformation options hiện tại. Quan trọng: ảnh gốc trên Cloudinary
  //    thường nhỏ (vd thumb 120×120), nếu giữ URL gốc sẽ bị stretch/mờ khi
  //    hiển thị ở kích thước lớn.
  //
  //    Format segment sau `/upload/`:
  //      - segments transformation: w_400,h_500,c_fill / f_auto,q_auto / ...
  //      - optional version: v<digits>
  //      - publicId path: <folder>/<file> (có thể có hoặc không có extension)
  //    Tất cả transformation segments nằm TRƯỚC version hoặc publicId.
  const cdnMatch = value.match(
    /^https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/(?:upload|delivery)\/(.+?)(?:\.[a-z]+)?$/i,
  )
  if (cdnMatch) {
    const parts = cdnMatch[1].split('/')
    // Tìm vị trí bắt đầu publicId: segment đầu tiên KHÔNG chứa ',' (transformation)
    // và KHÔNG match `^v\d+$` (version).
    const publicIdStart = parts.findIndex(
      (p) => !p.includes(',') && !/^v\d+$/.test(p),
    )
    const publicId =
      publicIdStart === -1 ? parts.join('/') : parts.slice(publicIdStart).join('/')

    const transforms = ['f_auto', 'q_auto']
    if (options.w) transforms.push(`w_${options.w}`)
    if (options.h) transforms.push(`h_${options.h}`)
    if (options.crop) transforms.push(`c_${options.crop}`)
    if (options.gravity) transforms.push(`g_${options.gravity}`)
    if (options.quality && options.quality !== 'auto') {
      transforms[transforms.indexOf('q_auto')] = `q_${options.quality}`
    }
    if (options.format && options.format !== 'auto') {
      transforms[transforms.indexOf('f_auto')] = `f_${options.format}`
    }
    return buildCloudinaryUrl(publicId, transforms)
  }

  // 2. URL external khác (không phải Cloudinary) — giữ nguyên
  if (/^https?:\/\//i.test(value)) {
    return value
  }

  // 3. Legacy path `/assets/...` — Vite serve public/ ở dev + build
  if (value.startsWith('/')) {
    return value
  }

  // 4. PublicId thuần (vd `avatars/abc-...`) — build Cloudinary URL
  const transforms = ['f_auto', 'q_auto']
  if (options.w) transforms.push(`w_${options.w}`)
  if (options.h) transforms.push(`h_${options.h}`)
  if (options.crop) transforms.push(`c_${options.crop}`)
  if (options.gravity) transforms.push(`g_${options.gravity}`)
  if (options.quality && options.quality !== 'auto') {
    transforms[transforms.indexOf('q_auto')] = `q_${options.quality}`
  }
  if (options.format && options.format !== 'auto') {
    transforms[transforms.indexOf('f_auto')] = `f_${options.format}`
  }

  return buildCloudinaryUrl(value, transforms)
}

/**
 * Preset URL cho avatar (vuông, fill, gravity face).
 */
export function avatarUrl(value, size = 200) {
  return toCdnUrl(value, { w: size, h: size, crop: 'fill', gravity: 'face' })
}

/**
 * Preset URL cho content image (giữ tỉ lệ, max width).
 */
export function contentUrl(value, maxWidth = 800) {
  return toCdnUrl(value, { w: maxWidth, c: 'limit' })
}
