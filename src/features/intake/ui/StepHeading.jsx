/** Heading block shared by every intake step: one h2 and one plain sentence. */
export function StepHeading({ title, description }) {
  return (
    <div>
      <h2 className="text-balance text-3xl font-bold leading-[1.1] tracking-[-0.025em] text-slate-900">
        {title}
      </h2>
      {description ? (
        <p className="mt-3 max-w-xl text-pretty text-[17px] leading-snug text-slate-600">
          {description}
        </p>
      ) : null}
    </div>
  )
}
