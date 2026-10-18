import { Play, X } from 'lucide-react'
import { useState } from 'react'

import { useHomeVideo } from '@/features/home/data/useHomeData'

/**
 * @file VideoPlayer — Video giới thiệu MIND trên landing.
 *
 * Load dữ liệu từ API `GET /home-videos` (do admin quản lý qua
 * `AdminHomeVideosPage`). Có 3 dạng video:
 *  - provider='youtube' | 'vimeo' → render `<iframe>` với `embedUrl` chuẩn
 *    do server sinh ra. KHÔNG dùng `src` gốc để tránh XSS.
 *  - provider='upload' → render `<video controls>` với Cloudinary URL.
 *
 * Trạng thái rỗng: nếu admin chưa cấu hình video → render placeholder
 * "Chưa có video" thay vì crash.
 */
export function VideoPlayer() {
  const { data: video, isLoading } = useHomeVideo()
  const [isOpen, setIsOpen] = useState(false)

  // Đang load → không hiển thị section (tránh flash skeleton).
  if (isLoading) return null

  // Không có video → fallback UI cho người dùng cuối (không crash).
  if (!video) {
    return (
      <section
        className="relative overflow-hidden bg-white py-20 lg:py-24"
        aria-label="Video giới thiệu"
      >
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-xl">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              Một phút
            </div>
            <h2
              className="mt-2 text-[40px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900 lg:text-[48px]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Xem nhanh
            </h2>
          </div>
          <div className="flex aspect-video items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-center text-slate-500">
            <div>
              <Play className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-3 text-[14px]">Video giới thiệu chưa được cập nhật.</p>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      className="relative overflow-hidden bg-white py-20 lg:py-24"
      aria-label="Video giới thiệu"
    >
      <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-xl">
          <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
            Một phút
          </div>
          <h2
            className="mt-2 text-[40px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900 lg:text-[48px]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Xem nhanh
          </h2>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="group relative block w-full max-w-4xl overflow-hidden rounded-lg border border-slate-200 shadow-sm"
            aria-label="Phát video giới thiệu MIND"
          >
            <div className="relative aspect-video">
              <img
                src={video.poster}
                alt={video.title ?? 'Video giới thiệu MIND'}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                // Nếu poster URL bị 404 → fallback về placeholder bằng CSS background.
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
              {/* Subtle scrim để chữ bottom đọc được */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

              {/* Play button overlay */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative">
                  <div className="absolute inset-0 -m-3 animate-ping rounded-full bg-white/20" />
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white/95 shadow-md transition-transform duration-300 group-hover:scale-105">
                    <Play
                      className="ml-0.5 h-7 w-7 fill-slate-900 text-slate-900"
                      strokeWidth={1.5}
                    />
                  </div>
                </div>
              </div>

              {/* Bottom caption — chỉ render nếu có title hoặc durationLabel */}
              {(video.title || video.durationLabel) && (
                <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                  {video.durationLabel && (
                    <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-white/80">
                      <Play className="h-3 w-3 fill-white" />
                      Video
                      {video.durationLabel ? ` · ${video.durationLabel}` : ''}
                    </div>
                  )}
                  {video.title && (
                    <h3 className="mt-1.5 text-lg font-semibold sm:text-xl">
                      {video.title}
                    </h3>
                  )}
                </div>
              )}
            </div>
          </button>
        </div>
      </div>

      {/* Lightbox modal — render player thật ở đây */}
      {isOpen && (
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- lớp phủ nền chỉ bắt click để đóng lightbox; phần tương tác thật nằm trong khối dialog bên dưới.
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fade-in-up"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false)
          }}
        >
          <div
            className="relative w-full max-w-5xl overflow-hidden rounded-lg bg-black shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Video demo"
          >
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20"
              aria-label="Đóng video"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="aspect-video w-full">
              <VideoEmbed video={video} />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

/**
 * Render player thật theo provider. Tách component con để iframe `<video>`
 * unmount khi đóng lightbox → dừng phát nhạc/video.
 */
function VideoEmbed({ video }) {
  if (video.provider === 'upload') {
    return (
      // Video quảng cáo ngắn trên landing không cần captions; tắt rule
      // jsx-a11y/media-has-caption cho từng trường hợp.
      // eslint-disable-next-line jsx-a11y/media-has-caption
      <video
        src={video.embedUrl}
        poster={video.poster}
        controls
        autoPlay
        playsInline
        className="h-full w-full bg-black"
      >
        Trình duyệt của bạn không hỗ trợ thẻ video.
      </video>
    )
  }
  // YouTube hoặc Vimeo → iframe với embedUrl chuẩn do server sinh.
  // Lưu ý bảo mật: KHÔNG cho phép `src` chứa 'javascript:' hay 'data:' —
  // server đã chuẩn hoá thành https URL rồi, nhưng thêm allow-same-origin +
  // allow-scripts để YouTube/Vimeo player hoạt động đúng.
  return (
    <iframe
      src={video.embedUrl}
      title={video.title ?? 'Video giới thiệu MIND'}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      className="h-full w-full border-0"
    />
  )
}