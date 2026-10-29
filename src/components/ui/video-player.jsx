import { Play, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { SectionHeading } from '@/components/ui'
import { useHomeVideo } from '@/features/home/data/useHomeData'

/**
 * @file VideoPlayer — intro video on the landing page.
 *
 * Data comes from `GET /home-videos` (managed in AdminHomeVideosPage):
 *  - provider 'youtube' | 'vimeo' → `<iframe>` using the server-built
 *    `embedUrl`. Never the raw source URL, to avoid XSS.
 *  - provider 'upload' → `<video controls>` with the Cloudinary URL.
 *
 * Behaviour changes in the redesign:
 *  - No video configured → the section renders nothing. The old dashed
 *    "Video chưa được cập nhật" placeholder showed visitors an unfinished page.
 *  - The looping `animate-ping` halo on the play button was removed (constant
 *    motion competes with the content and ignores reduced-motion needs).
 *  - The lightbox closes on Escape, moves focus to the close button on open
 *    and returns it to the trigger on close, so keyboard users are never stuck.
 */
export function VideoPlayer() {
  const { data: video, isLoading } = useHomeVideo()
  const [isOpen, setIsOpen] = useState(false)
  const triggerRef = useRef(null)
  const closeRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return undefined
    closeRef.current?.focus()
    const trigger = triggerRef.current
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      trigger?.focus()
    }
  }, [isOpen])

  if (isLoading || !video) return null

  return (
    <section className="bg-white py-20 lg:py-28" aria-label="Video giới thiệu">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Xem nhanh"
          title={'MIND hoạt động <em>như thế nào</em>'}
          description={video.title}
          align="center"
        />

        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen(true)}
          className="group relative block w-full overflow-hidden rounded-3xl shadow-lg ring-1 ring-slate-900/5 transition-transform duration-150 active:scale-[0.99]"
          aria-label={`Phát video giới thiệu MIND${video.durationLabel ? `, ${video.durationLabel}` : ''}`}
        >
          <span className="relative block aspect-video bg-slate-100">
            <img
              src={video.poster}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
            <span className="absolute inset-0 flex items-center justify-center bg-slate-900/10">
              <span className="cbt-material flex h-16 w-16 items-center justify-center rounded-full transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                <Play
                  className="ml-0.5 h-7 w-7 fill-slate-900 text-slate-900"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </span>
            </span>
            {video.durationLabel && (
              <span className="cbt-material absolute bottom-4 right-4 rounded-full px-3 py-1 text-sm font-semibold tabular-nums text-slate-900">
                {video.durationLabel}
              </span>
            )}
          </span>
        </button>
      </div>

      {isOpen && (
        // The backdrop only needs to catch pointer clicks; Escape and the close
        // button cover keyboard users, so the static-element rules don't apply.
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false)
          }}
        >
          <div
            className="relative w-full max-w-5xl overflow-hidden rounded-2xl bg-black shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label={video.title ?? 'Video giới thiệu MIND'}
          >
            <button
              ref={closeRef}
              type="button"
              onClick={() => setIsOpen(false)}
              className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-[transform,background-color] duration-150 hover:bg-white/25 active:scale-95"
              aria-label="Đóng video"
            >
              <X className="h-5 w-5" aria-hidden="true" />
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

/** Separate component so the iframe/video unmounts on close and stops playback. */
function VideoEmbed({ video }) {
  if (video.provider === 'upload') {
    return (
      // Short promo clip on the landing page; captions are not available.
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
  // YouTube / Vimeo: `embedUrl` is normalised to https by the server.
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
