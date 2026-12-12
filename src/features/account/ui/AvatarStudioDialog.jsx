/**
 * @file AvatarStudioDialog — chọn "nhân vật hoạt hình" làm ảnh đại diện.
 *
 * Người dùng trang Hồ sơ trước đây chỉ có 1 vòng tròn chữ cái đầu, không có
 * cách nào đổi ảnh. Dialog này cho: chọn phong cách nhân vật, tạo nhân vật
 * ngẫu nhiên, chọn màu nền, xem trước ở 2 kích thước rồi lưu.
 *
 * Toàn bộ ảnh dựng tại trình duyệt bằng DiceBear (xem `domain/avatarSpec`), nên
 * không cần upload và kết quả hiển thị tức thì.
 */
import { Dices, Shuffle } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  AVATAR_BACKGROUNDS,
  AVATAR_STYLES,
  DEFAULT_AVATAR_BACKGROUND,
  DEFAULT_AVATAR_STYLE,
  buildAvatarSpec,
  parseAvatarSpec,
  randomAvatarSpec,
} from '../domain/avatarSpec'

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui'
import { avatarSpecToDataUri } from '@/features/account/domain/avatarSpec'
import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {string|null|undefined} props.value - giá trị `avatar` hiện tại trong DB
 * @param {string} [props.name] - dùng làm seed gợi ý lần đầu
 * @param {(spec: string) => Promise<void>|void} props.onSave - nhận spec đã ghép
 */
export function AvatarStudioDialog({ open, onOpenChange, value, name = '', onSave }) {
  const initial = useMemo(
    () =>
      parseAvatarSpec(value) ??
      randomAvatarSpec({ style: DEFAULT_AVATAR_STYLE, background: DEFAULT_AVATAR_BACKGROUND }),
    [value],
  )
  const [spec, setSpec] = useState(initial)
  const [saving, setSaving] = useState(false)

  // Dialog mở lại sau khi đóng cần khớp giá trị mới nhất trong DB.
  const [seededFrom, setSeededFrom] = useState(value)
  if (seededFrom !== value && open) {
    setSeededFrom(value)
    setSpec(initial)
  }

  const parsed = parseAvatarSpec(spec) ?? {
    style: DEFAULT_AVATAR_STYLE,
    seed: name || 'avatar',
    background: DEFAULT_AVATAR_BACKGROUND,
  }
  const preview = avatarSpecToDataUri(parsed, { size: 256 })

  const pickStyle = (style) => setSpec(buildAvatarSpec({ ...parsed, style }))
  const pickBackground = (background) => setSpec(buildAvatarSpec({ ...parsed, background }))
  const shuffle = () => setSpec(randomAvatarSpec({ style: parsed.style, background: parsed.background }))

  const save = async () => {
    setSaving(true)
    try {
      await onSave(spec)
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ảnh đại diện của bạn</DialogTitle>
          <DialogDescription>
            Chọn một nhân vật hoạt hình — khách hàng sẽ thấy ảnh này khi trò chuyện với bạn.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 sm:flex-row">
          <div className="mx-auto flex w-full max-w-[220px] flex-col items-center gap-3">
            <img
              src={preview}
              alt="Xem trước ảnh đại diện"
              width={176}
              height={176}
              className="h-44 w-44 rounded-full bg-white ring-1 ring-slate-900/[0.06]"
            />
            <Button type="button" variant="tinted" size="sm" onClick={shuffle}>
              <Shuffle aria-hidden="true" />
              Tạo nhân vật khác
            </Button>
          </div>

          <div className="min-w-0 flex-1 space-y-5">
            <div>
              <p className="mb-2 text-[13px] font-medium text-slate-600">Phong cách</p>
              <div
                role="group"
                aria-label="Phong cách nhân vật"
                className="grid grid-cols-3 gap-2"
              >
                {AVATAR_STYLES.map((entry) => {
                  const active = entry.id === parsed.style
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => pickStyle(entry.id)}
                      className={cn(
                        'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                        active
                          ? 'border-brand-500 bg-brand-50/60 text-brand-700'
                          : 'border-[var(--color-border)] text-slate-600 hover:border-brand-300 hover:bg-slate-900/[0.02]',
                      )}
                    >
                      <img
                        src={avatarSpecToDataUri({ ...parsed, style: entry.id }, { size: 96 })}
                        alt=""
                        width={40}
                        height={40}
                        className="h-10 w-10 rounded-full"
                      />
                      <span className="text-[11px] font-medium leading-tight">{entry.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-[13px] font-medium text-slate-600">Màu nền</p>
              <div role="group" aria-label="Màu nền" className="flex flex-wrap gap-2">
                {AVATAR_BACKGROUNDS.map((background) => {
                  const active = background === parsed.background
                  return (
                    <button
                      key={background}
                      type="button"
                      aria-label={`Màu nền ${background}`}
                      aria-pressed={active}
                      onClick={() => pickBackground(background)}
                      style={{ backgroundColor: `#${background}` }}
                      className={cn(
                        'h-8 w-8 rounded-full border transition',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
                        active
                          ? 'border-brand-600 ring-2 ring-brand-500 ring-offset-2'
                          : 'border-slate-900/10 hover:border-slate-900/25',
                      )}
                    />
                  )
                })}
              </div>
            </div>

            <p className="flex items-start gap-2 rounded-lg bg-slate-900/[0.035] px-3 py-2 text-xs text-slate-600">
              <Dices className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Nhân vật được vẽ ngay trên máy bạn bằng thư viện mã nguồn mở DiceBear — không cần
              tải ảnh lên, và có thể đổi bất cứ lúc nào.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="tinted" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button type="button" variant="brand" disabled={saving} onClick={save}>
            {saving ? 'Đang lưu...' : 'Dùng nhân vật này'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
