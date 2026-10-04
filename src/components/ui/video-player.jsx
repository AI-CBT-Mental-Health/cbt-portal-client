import { useState } from 'react'
import { Play, X } from 'lucide-react'

import { DecorativeBlob, SectionHeading } from '@/components/ui'

/**
 * @file VideoPlayer — Custom thumbnail + play button overlay + modal lightbox.
 * Pattern từ 573 video section (video-thumb.jpg + play-icon.png).
 */
export function VideoPlayer() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <section
      className="relative overflow-hidden bg-white py-20"
      aria-label="Video giới thiệu"
    >
      <DecorativeBlob color="primary" size="lg" position="top-right" opacity={0.08} />
      <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.08} />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Video giới thiệu"
          title={'CBT Portal <em>hoạt động</em> như thế nào?'}
          description="Xem video 3 phút để hiểu rõ hành trình trị liệu từ đánh giá ban đầu đến kết quả cuối cùng."
          align="center"
          withDivider
        />

        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="group relative block w-full max-w-4xl overflow-hidden rounded-2xl shadow-2xl"
            aria-label="Phát video giới thiệu CBT Portal"
          >
            <div className="relative aspect-video">
              <img
                src="/assets/573-eduwell/images/video-thumb.jpg"
                alt="Video giới thiệu CBT Portal"
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

              {/* Play button overlay */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative">
                  {/* Pulse ring */}
                  <div className="absolute inset-0 -m-4 animate-ping rounded-full bg-white/30" />
                  <div className="absolute inset-0 -m-2 animate-pulse rounded-full bg-white/40" />

                  {/* Main play button */}
                  <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white/95 shadow-2xl transition-transform duration-300 group-hover:scale-110">
                    <Play
                      className="ml-1 h-9 w-9 fill-brand-600 text-brand-600"
                      strokeWidth={1.5}
                    />
                  </div>
                </div>
              </div>

              {/* Bottom caption */}
              <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/80">
                  <Play className="h-3 w-3 fill-white" />
                  Video · 3:24 phút
                </div>
                <h3 className="mt-2 text-xl font-bold sm:text-2xl">
                  Hành trình chữa lành cùng CBT Portal
                </h3>
                <p className="mt-1 text-sm text-white/80">
                  Câu chuyện từ thân chủ và tham vấn viên
                </p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Lightbox modal (placeholder - trong production sẽ nhúng YouTube/Vimeo) */}
      {isOpen && (
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- lớp phủ nền chỉ bắt click để đóng lightbox; phần tương tác thật nằm trong khối dialog bên dưới.
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fade-in-up"
          // Chỉ đóng khi bấm TRÚNG lớp phủ. Dùng `e.target === e.currentTarget`
          // thay vì stopPropagation trên lớp con: không cần handler nào ở lớp
          // bên trong nên không phát sinh lỗi a11y "static element interactions".
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false)
          }}
        >
          <div
            className="relative w-full max-w-5xl overflow-hidden rounded-2xl bg-black shadow-2xl"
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

            <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-brand-900 to-secondary-900 p-8 text-center text-white">
              <div>
                <Play className="mx-auto h-16 w-16 fill-white/30 text-white/30" />
                <h3 className="mt-4 text-2xl font-bold">Video demo sẽ được nhúng ở đây</h3>
                <p className="mt-2 text-sm text-white/70">
                  Trong production, video sẽ được nhúng qua YouTube/Vimeo iframe
                </p>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="mt-6 cbt-btn-pill text-sm"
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
