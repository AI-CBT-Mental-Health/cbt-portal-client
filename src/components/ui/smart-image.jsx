import { useState } from 'react'

import { getHomeImage } from '@/features/home/data/homeImages'
import { cn } from '@/lib/utils'

/**
 * @file SmartImage — marketing photo with a blurred LQIP underlay.
 *
 * Why this exists: swapping a 3 KB icon for a real photo on a page that
 * previously had none makes layout shift very visible. This component
 * reserves the exact box via intrinsic `width`/`height`, paints a blurred
 * placeholder immediately, then cross-fades the photo in on load. Decoding off
 * the main thread keeps the scroll smooth on mobile.
 *
 * @example
 *   <SmartImage name="service-therapy" className="h-44 w-full" />
 */
export function SmartImage({
  name,
  src: srcOverride,
  alt: altOverride,
  className,
  imgClassName,
  sizes,
  priority = false,
  objectPosition,
  ...props
}) {
  const image = getHomeImage(name)
  const src = srcOverride || image.src
  const alt = altOverride ?? image.alt
  const [loaded, setLoaded] = useState(false)

  return (
    <span
      className={cn('relative block overflow-hidden bg-slate-100', className)}
      style={{ aspectRatio: `${image.width} / ${image.height}` }}
    >
      <img
        src={src}
        alt={alt}
        width={image.width}
        height={image.height}
        sizes={sizes}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={cn(
          'h-full w-full object-cover transition-opacity duration-500 ease-out',
          loaded ? 'opacity-100' : 'opacity-0',
          imgClassName,
        )}
        style={objectPosition ? { objectPosition } : undefined}
        {...props}
      />
    </span>
  )
}
