/**
 * @file avatarSpec — đặc tả avatar "nhân vật hoạt hình" sinh bằng DiceBear.
 *
 * VÌ SAO KHÔNG LƯU ẢNH: hồ sơ người dùng cần upload qua Cloudinary (phụ thuộc
 * cấu hình + chờ mạng). Nhân vật hoạt hình thì ngược lại — chỉ cần 3 thông số
 * (kiểu nhân vật, seed, màu nền) là dựng lại được y hệt bằng thư viện mã
 * nguồn mở DiceBear (MIT, chạy hoàn toàn offline trong trình duyệt). Ta lưu
 * chuỗi gọn `< 60 ký tự` vào `users.avatar` (nvarchar 500) thay vì một ảnh
 * thật, nên không cần upload, không phụ thuộc CDN, và đổi kiểu nhân vật chỉ là
 * 1 phép gán chuỗi.
 *
 * Định dạng: `dicebear:<style>:<seed>:<background>`
 *  - `style`      — id trong `AVATAR_STYLES` (`adventurer`, `avataaars`, ...)
 *  - `seed`       — chuỗi bất kỳ, DiceBear băm ra bộ đặc điểm khuôn mặt
 *  - `background` — mã hex 6 ký tự KHÔNG kèm `#` (DiceBear yêu cầu vậy)
 *
 * Cột `users.avatar` từ lâu đã chứa URL ảnh (`https://...`, `/assets/...`)
 * nên `parseAvatarSpec()` trả `null` với mọi giá trị không khớp tiền tố —
 * component hiển thị rơi về `<img>` như trước.
 */
import * as adventurer from '@dicebear/adventurer'
import * as avataaars from '@dicebear/avataaars'
import * as bottts from '@dicebear/bottts'
import * as lorelei from '@dicebear/lorelei'
import * as notionists from '@dicebear/notionists'
import * as personas from '@dicebear/personas'
import { createAvatar } from '@dicebear/core'

/** Tiền tố nhận diện spec trong cột `users.avatar`. */
export const AVATAR_SPEC_PREFIX = 'dicebear:'

/**
 * Bộ kiểu nhân vật được chọn lọc: đủ đa dạng (hoạt hình, người que, robot,
 * tối giản) mà không kéo cả 30 gói style của DiceBear vào bundle.
 */
export const AVATAR_STYLES = Object.freeze([
  { id: 'adventurer', label: 'Phiêu lưu', style: adventurer },
  { id: 'avataaars', label: 'Hoạt hình', style: avataaars },
  { id: 'lorelei', label: 'Nét vẽ', style: lorelei },
  { id: 'notionists', label: 'Phác thảo', style: notionists },
  { id: 'personas', label: 'Chân dung', style: personas },
  { id: 'bottts', label: 'Robot', style: bottts },
])

/** Nền pastel — đủ tương phản với nét vẽ đen/xám của nhân vật. */
export const AVATAR_BACKGROUNDS = Object.freeze([
  'ede9fe',
  'fce7f3',
  'dbeafe',
  'dcfce7',
  'fef3c7',
  'fee2e2',
  'e2e8f0',
  'ccfbf1',
])

export const DEFAULT_AVATAR_STYLE = 'adventurer'
export const DEFAULT_AVATAR_BACKGROUND = 'ede9fe'

const HEX_6 = /^[0-9a-f]{6}$/i

function styleById(id) {
  return AVATAR_STYLES.find((entry) => entry.id === id) ?? null
}

/**
 * Đọc spec từ chuỗi trong DB.
 *
 * @param {string|null|undefined} value
 * @returns {{style: string, seed: string, background: string}|null}
 *   `null` khi không phải spec DiceBear (avatar là URL ảnh, hoặc rỗng).
 */
export function parseAvatarSpec(value) {
  if (typeof value !== 'string' || !value.startsWith(AVATAR_SPEC_PREFIX)) return null
  const parts = value.slice(AVATAR_SPEC_PREFIX.length).split(':')
  if (parts.length !== 3) return null
  const [style, seed, background] = parts
  if (!styleById(style) || !HEX_6.test(background)) return null
  // Seed có thể chứa bất kỳ ký tự nào trừ `:` (đã tách theo `:`), nhưng không
  // được rỗng — rỗng thì DiceBear rơi về seed ngẫu nhiên và avatar "nhảy"
  // mỗi lần render.
  const safeSeed = seed.trim()
  if (!safeSeed) return null
  return { style, seed: safeSeed, background: background.toLowerCase() }
}

/**
 * Ghép spec thành chuỗi lưu DB.
 *
 * Dấu `:` trong seed bị thay bằng `-` để chuỗi luôn tách được đúng 3 phần.
 */
export function buildAvatarSpec({ style, seed, background }) {
  const safeStyle = styleById(style) ? style : DEFAULT_AVATAR_STYLE
  const safeSeed = String(seed ?? '')
    .trim()
    .replace(/[:]+/g, '-')
    .slice(0, 60)
  const safeBackground = HEX_6.test(background)
    ? background.toLowerCase()
    : DEFAULT_AVATAR_BACKGROUND
  return `${AVATAR_SPEC_PREFIX}${safeStyle}:${safeSeed || 'avatar'}:${safeBackground}`
}

/**
 * Spec ngẫu nhiên — dùng cho nút "Tạo nhân vật khác".
 *
 * @param {{style?: string, background?: string}} [base]
 */
export function randomAvatarSpec(base = {}) {
  const styles = AVATAR_STYLES.map((entry) => entry.id)
  const pick = (list) => list[Math.floor(Math.random() * list.length)]
  return buildAvatarSpec({
    style: base.style ?? pick(styles),
    seed: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    background: base.background ?? pick(AVATAR_BACKGROUNDS),
  })
}

/** Cache data URI theo spec — cùng spec render 100 lần chỉ dựng SVG 1 lần. */
const RENDER_CACHE = new Map()

/**
 * Dựng SVG data URI từ spec.
 *
 * @param {{style: string, seed: string, background: string}} spec
 * @param {{size?: number, radius?: number}} [options]
 * @returns {string} data URI dán thẳng vào `<img src>`; rỗng khi kiểu lạ.
 */
export function avatarSpecToDataUri(spec, options = {}) {
  const entry = spec ? styleById(spec.style) : null
  if (!entry) return ''
  const size = options.size ?? 160
  const radius = options.radius ?? 50
  const key = `${spec.style}|${spec.seed}|${spec.background}|${size}|${radius}`
  const cached = RENDER_CACHE.get(key)
  if (cached) return cached
  const uri = createAvatar(entry.style, {
    seed: spec.seed,
    size,
    radius,
    backgroundColor: [spec.background],
  }).toDataUri()
  RENDER_CACHE.set(key, uri)
  return uri
}

/** `true` khi giá trị trong DB là spec DiceBear (không phải URL ảnh). */
export function isAvatarSpec(value) {
  return parseAvatarSpec(value) !== null
}
