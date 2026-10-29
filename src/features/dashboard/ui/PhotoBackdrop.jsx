import { cn } from '@/lib/utils'

/**
 * Decorative photograph that fills its parent, plus a bottom scrim so white
 * copy on top stays above 4.5:1. The parent must create a stacking context
 * (`isolate`) and clip overflow. Alt text is empty on purpose: the surrounding
 * link or heading already says what the tile is.
 *
 * @param {{ image: import('../data/dashboardImages').DashboardImage, scrim?: string, imgClassName?: string, objectPosition?: string }} props
 */
export function PhotoBackdrop({
  image,
  objectPosition,
  scrim = 'from-black/75 via-black/25 to-black/5',
  imgClassName,
}) {
  return (
    <>
      <img
        src={image.src}
        alt=""
        aria-hidden="true"
        width={image.width}
        height={image.height}
        loading="lazy"
        decoding="async"
        draggable={false}
        style={objectPosition ? { objectPosition } : undefined}
        className={cn('absolute inset-0 -z-10 h-full w-full object-cover', imgClassName)}
      />
      <div aria-hidden="true" className={cn('absolute inset-0 -z-10 bg-gradient-to-t', scrim)} />
    </>
  )
}
