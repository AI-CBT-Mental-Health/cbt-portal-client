import { cn } from '@/lib/utils'

/**
 * @file SectionHeading — eyebrow + title (with optional <em> accent) + lead.
 *
 * Two sizes:
 *  - `lg` (default): landing / page sections. Renders an `h2` so the outline
 *    stays valid under the page-level `h1` (the old h6/h4 pair skipped levels).
 *  - `sm`: a heading inside a card or panel. Renders an `h3`.
 *
 * `title` accepts a trusted, static HTML string so callers can wrap a word in
 * `<em>`; never pass user-generated content.
 *
 * Legacy props `icon` and `withDivider` are accepted and ignored on purpose:
 * decorative icons and gradient divider bars were removed in the redesign, and
 * destructuring them here keeps them from leaking onto the DOM node.
 * `subtitle` is an alias of `description`.
 *
 * @example
 *   <SectionHeading
 *     eyebrow="Dịch vụ"
 *     title="Chương trình <em>hỗ trợ</em> tâm lý"
 *     description="Đội ngũ chuyên gia đồng hành cùng bạn..."
 *     align="center"
 *   />
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  subtitle,
  align = 'left',
  size = 'lg',
  className,
  // eslint-disable-next-line no-unused-vars -- legacy props, intentionally dropped
  icon,
  // eslint-disable-next-line no-unused-vars -- legacy props, intentionally dropped
  withDivider,
  ...props
}) {
  const lead = description ?? subtitle
  const Title = size === 'sm' ? 'h3' : 'h2'

  return (
    <div
      className={cn('cbt-section-heading', className)}
      data-align={align}
      data-size={size}
      {...props}
    >
      {eyebrow && <p className="cbt-section-eyebrow">{eyebrow}</p>}
      {title && <Title dangerouslySetInnerHTML={{ __html: title }} />}
      {lead && <p className="cbt-section-lead">{lead}</p>}
    </div>
  )
}
