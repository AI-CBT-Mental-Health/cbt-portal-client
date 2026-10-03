import { cn } from '@/lib/utils'

/**
 * @file SectionHeading — pattern từ legacy 573 EduWell: h6 uppercase + h4
 * với <em> accent gradient + paragraph. Dùng `.cbt-section-heading` từ CSS.
 *
 * @example
 *   <SectionHeading
 *     eyebrow="Dịch vụ"
 *     title="Chương trình {<em>hỗ trợ</em>} tâm lý"
 *     description="Đội ngũ chuyên gia đồng hành cùng bạn..."
 *     align="center"
 *     withDivider
 *   />
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  withDivider = false,
  className,
  ...props
}) {
  return (
    <div
      className={cn('cbt-section-heading', className)}
      data-align={align}
      data-divider={withDivider ? 'true' : 'false'}
      {...props}
    >
      {eyebrow && <h6>{eyebrow}</h6>}
      {/* title là HTML string cho phép user viết {<em>word</em>}. */}
      {title && (
        <h4 dangerouslySetInnerHTML={{ __html: title }} />
      )}
      {description && <p>{description}</p>}
    </div>
  )
}
