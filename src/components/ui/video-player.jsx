import { Play, X } from 'lucide-react'
import { useState } from 'react'

/**
 * @file VideoPlayer — Custom thumbnail + play button overlay + modal lightbox.
 * Editorial redesign: bỏ 2 DecorativeBlob + shadow-2xl → shadow-sm.
 * Thumbnail bo nhỏ, play button gọn.
 */
export function VideoPlayer() {
  const [isOpen, setIsOpen] = useState(false)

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
                src="/assets/573-eduwell/images/video-thumb.jpg"
                alt="Video giới thiệu MIND"
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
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

              {/* Bottom caption */}
              <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-white/80">
                  <Play className="h-3 w-3 fill-white" />
                  Video · 3:24 phút
                </div>
                <h3 className="mt-1.5 text-lg font-semibold sm:text-xl">
                  Hành trình chữa lành cùng MIND
                </h3>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Lightbox modal */}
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

            <div className="flex aspect-video items-center justify-center bg-slate-900 p-8 text-center text-white">
              <div>
                <Play className="mx-auto h-12 w-12 fill-white/30 text-white/30" />
                <h3 className="mt-4 text-xl font-semibold">Video demo sẽ được nhúng ở đây</h3>
                <p className="mt-2 text-sm text-white/70">
                  Trong production, video sẽ được nhúng qua YouTube/Vimeo iframe
                </p>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  style={{ color: '#0f172a' }}
                  className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-white px-5 text-[14px] font-bold"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
