/**
 * @file Export tất cả UI primitives (shadcn + design-system mở rộng) ở 1 chỗ.
 *
 * Design Soul Revival — Phase 2 đã thêm SectionHeading, DecorativeBlob,
 * Counter, GradientText cho marketing/dashboard pattern.
 */
export { Button } from './button'
export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from './card'
export { Input, Textarea, Label } from './input'
export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectLabel,
} from './select'
export { MultiSelect } from './multi-select'
export { FileUpload, UPLOAD_ACCEPT } from './file-upload'
export { UploadList } from './upload-list'
export { ImageCropModal } from './image-crop-modal'
export { Drawer } from './drawer'
export { Badge } from './badge'
export { Skeleton, Separator, Alert } from './feedback'
export { Progress } from './progress'
export { Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription, DialogTrigger, DialogClose } from './dialog'
export { ConfirmDialog } from './confirm-dialog'
export { Tabs, TabsList, TabsTrigger, TabsContent } from './tabs'
// shadcn primitives mới (radix-nova style) — generate bằng CLI.
export { Checkbox } from './checkbox'
export {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from './popover'
export { Switch } from './switch'
export { Slider } from './slider'
export { RadioGroup, RadioGroupItem } from './radio-group'
export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip'
export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarBadge,
} from './avatar'
export { UserAvatar } from './user-avatar'
export { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from './accordion'
export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from './dropdown-menu'
export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
} from './sheet'
export { notify } from './notify'

// Design Soul Revival — Phase 2.5
export { SectionHeading } from './section-heading'
export { DecorativeBlob } from './decorative-blob'
export { Counter } from './counter'
export { GradientText } from './gradient-text'
export { SmartImage } from './smart-image'

// Drag-to-reorder list (FE Phase N) — wrapper quanh @dnd-kit/sortable.
export { SortableList, DragHandle } from './sortable-list'

// HomePage Premium Sections (Design Soul Revival — Phase 3)
export { HeroBanner } from './hero-banner'
export { TrustBadges } from './trust-badges'
export { StatsRow } from './stats-row'
export { HowItWorks } from './how-it-works'
export { ServicesGrid } from './services-grid'
export { CoursesTabs } from './courses-tabs'
export { MidCta } from './mid-cta'
export { TeamGrid } from './team-grid'
export { CounselorCard } from './counselor-card'
export { PageHero, PageHeroStat } from './page-hero'
export { PublicFilterTabs } from './public-filter-tabs'
export { ClosingCta } from './closing-cta'
export { TestimonialsCarousel } from './testimonials-carousel'
export { VideoPlayer } from './video-player'
export { FaqAccordion } from './faq-accordion'
export { NewsletterForm } from './newsletter-form'
export { CrisisBanner } from './crisis-banner'
export { RichFooter } from './rich-footer'

// Editorial primitives (Phase 4 — /therapist redesign; tái dùng cho /client)
//   Bao gồm: Hero + Section + Stat + Empty + Row/RowList + TabBar +
//   Callout + shared keyframes.
export * from './editorial'
