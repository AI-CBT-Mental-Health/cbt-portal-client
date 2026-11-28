/**
 * Large-title header for client inner pages (the iOS "large title" pattern):
 * one bold title, one plain sentence, optional trailing content. Tracking is
 * negative because the type is large; the description stays at body tracking.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.description]
 * @param {import('react').ReactNode} [props.children] - content under the text
 */
export function ClientPageHeader({ title, description, children }) {
  return (
    <header>
      <h1 className="text-balance text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl">
        {title}
      </h1>
      {description ? (
        <p
          className="mt-2 max-w-2xl text-pretty text-base leading-relaxed text-slate-600"
          style={{ animationDelay: '60ms' }}
        >
          {description}
        </p>
      ) : null}
      {children ? (
        <div className="ed-rise mt-6" style={{ animationDelay: '120ms' }}>
          {children}
        </div>
      ) : null}
    </header>
  )
}
