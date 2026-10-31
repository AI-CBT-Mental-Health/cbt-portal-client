import { Slider as SliderPrimitive } from 'radix-ui'

import { cn } from '@/lib/utils'

/**
 * Slider primitive — shadcn on Radix, Apple-style: thin track, white knob
 * with soft shadow, brand fill.
 */
function Slider({ className, defaultValue, value, min = 0, max = 100, ...props }) {
  const values = value ?? defaultValue ?? [min]

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn(
        'relative flex w-full touch-none select-none items-center data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-slate-900/[0.08]"
      >
        <SliderPrimitive.Range data-slot="slider-range" className="absolute h-full bg-brand-600" />
      </SliderPrimitive.Track>
      {values.map((_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={index}
          className="block size-5 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.2),0_0_0_0.5px_rgba(0,0,0,0.06)] transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/30 active:scale-110"
        />
      ))}
    </SliderPrimitive.Root>
  )
}

export { Slider }
