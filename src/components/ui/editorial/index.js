/**
 * @file Editorial primitives — design system atom cho /therapist redesign.
 *
 * Phong cách editorial (typography-driven, mảnh, tone-on-tone) lấy cảm hứng
 * từ 10/16 page /client đã redesign. Mục tiêu: thay thế card-heavy scaffolded
 * template bằng serif headline + ruler-line section + divide-y row list.
 *
 * Triết lý:
 *   - KHÔNG dùng <Card> bao section.
 *   - Hero: serif 44px + gradient italic em + CTA inline-link.
 *   - Section: border-b border-slate-200 + serif h2 28px.
 *   - Row: <ol class="divide-y divide-slate-200"> với <li> per row.
 *   - Stat: serif 42px tabular-nums, severity color.
 *   - CTA: stroke-only SVG arrow 16×16 + underline <Link>.
 *
 * Tham chiếu đầy đủ editorial pattern: src/pages/ClientDashboardPage.jsx.
 */
export { EditorialHero } from './EditorialHero'
export { EditorialSection } from './EditorialSection'
export { EditorialStat } from './EditorialStat'
export { EditorialEmpty } from './EditorialEmpty'
export { EditorialRowList } from './EditorialRowList'
export { EditorialScrollList } from './EditorialScrollList'
export { EditorialRow } from './EditorialRow'
export { EditorialTabBar } from './EditorialTabBar'
export { EditorialCallout } from './EditorialCallout'
export { EditorialKeyframes } from './EditorialKeyframes'
