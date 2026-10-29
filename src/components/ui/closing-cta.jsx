import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

const PRIMARY =
  'group inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-base font-semibold text-slate-900 transition-[transform,background-color] duration-150 hover:bg-brand-50 active:scale-[0.97]'
const SECONDARY =
  'inline-flex min-h-12 items-center rounded-full border border-white/40 px-6 text-base font-semibold text-white transition-[transform,background-color,border-color] duration-150 hover:border-white hover:bg-white/10 active:scale-[0.97]'

/**
 * @file ClosingCta — dark closing band: one decision, one quiet alternative.
 * Same treatment as the final section of the landing page.
 *
 * @param {object} props
 * @param {string} props.id - heading id (labels the section)
 * @param {{to: string, label: string}} props.primary
 * @param {{to: string, label: string}} [props.secondary]
 */
export function ClosingCta({ id, title, description, primary, secondary }) {
  return (
    <section className="bg-slate-900 py-20 text-white lg:py-24" aria-labelledby={id}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2
          id={id}
          className="max-w-2xl text-balance text-4xl font-bold leading-[1.06] tracking-[-0.03em] sm:text-5xl"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-300">{description}</p>
        )}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to={primary.to} className={PRIMARY}>
            {primary.label}
            <ArrowRight
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
              strokeWidth={2.5}
              aria-hidden="true"
            />
          </Link>
          {secondary && (
            <Link to={secondary.to} className={SECONDARY}>
              {secondary.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
