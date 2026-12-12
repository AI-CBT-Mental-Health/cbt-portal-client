/**
 * @file UserAvatar — avatar người dùng, hiểu cả ảnh thật lẫn "nhân vật hoạt hình".
 *
 * Cột `users.avatar` có 3 dạng giá trị:
 *  1. URL ảnh (Cloudinary, `/assets/...`) → render `<img>`.
 *  2. Spec DiceBear (`dicebear:<style>:<seed>:<bg>`) → dựng SVG cục bộ.
 *  3. Rỗng → chữ cái đầu trên nền thương hiệu.
 *
 * Gom vào 1 component để mọi chỗ hiển thị avatar (hero hồ sơ, chat, danh sách)
 * cùng một quy tắc, thay vì mỗi nơi tự đoán giá trị trong DB là gì.
 */
import { Avatar, AvatarFallback, AvatarImage } from './avatar'

import { avatarInitials } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { avatarSpecToDataUri, parseAvatarSpec } from '@/features/account/domain/avatarSpec'
import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {string|null|undefined} props.src - giá trị `avatar` trong DB
 * @param {string} [props.name] - dùng cho chữ cái đầu khi không có ảnh
 * @param {number} [props.size=96] - đường kính (px)
 * @param {string} [props.className]
 * @param {string} [props.fallbackClassName]
 */
export function UserAvatar({ src, name = '', size = 96, className, fallbackClassName }) {
  const spec = parseAvatarSpec(src)
  const imageSrc = spec
    ? avatarSpecToDataUri(spec, { size: Math.max(size * 2, 128) })
    : toCdnUrl(src, { w: Math.max(size * 2, 128), h: Math.max(size * 2, 128), crop: 'fill', gravity: 'face' })

  return (
    <Avatar
      className={cn('shrink-0', className)}
      style={{ width: size, height: size }}
      aria-label={name ? `Ảnh đại diện của ${name}` : 'Ảnh đại diện'}
    >
      {imageSrc ? <AvatarImage src={imageSrc} alt="" /> : null}
      <AvatarFallback
        className={cn(
          'bg-brand-600 text-2xl font-semibold text-white',
          fallbackClassName,
        )}
        style={{ fontSize: Math.max(12, Math.round(size * 0.38)) }}
        aria-hidden="true"
      >
        {avatarInitials(name)}
      </AvatarFallback>
    </Avatar>
  )
}
