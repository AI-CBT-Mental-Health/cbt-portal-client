/**
 * @file Export tất cả UI primitives (shadcn + design-system mở rộng) ở 1 chỗ.
 *
 * Design Soul Revival — Phase 2 đã thêm SectionHeading, DecorativeBlob,
 * Counter, GradientText cho marketing/dashboard pattern.
 */
export { Button, buttonVariants } from './button'
export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  cardVariants,
} from './card'
export { Input, Textarea, Label, Select } from './input'
export { Badge, badgeVariants } from './badge'
export { Skeleton, Separator, Alert } from './feedback'

// Design Soul Revival — Phase 2.5 (mới)
export { SectionHeading } from './section-heading'
export { DecorativeBlob } from './decorative-blob'
export { Counter } from './counter'
export { GradientText } from './gradient-text'
