import { BarChart3, BookOpen, ChevronRight, MessageCircle, PenLine } from 'lucide-react'
import { Link } from 'react-router-dom'

import { dashboardImages } from '../data/dashboardImages'

import { PhotoBackdrop } from './PhotoBackdrop'

const TILES = [
  {
    to: '/client/chat/ai',
    label: 'Trò chuyện với AI',
    sub: 'Luôn sẵn sàng, 24/7',
    icon: MessageCircle,
    image: dashboardImages.chat,
  },
  {
    to: '/client/mood',
    label: 'Nhật ký tâm trạng',
    sub: 'Ghi lại cảm xúc hôm nay',
    icon: PenLine,
    image: dashboardImages.mood,
  },
  {
    to: '/client/screening',
    label: 'Làm lại sàng lọc',
    sub: 'PHQ-9 · GAD-7',
    icon: BarChart3,
    image: dashboardImages.screening,
  },
  {
    to: '/client/sessions?tab=mine',
    label: 'Bài tập CBT',
    sub: 'Thực hành mỗi ngày',
    icon: BookOpen,
    image: dashboardImages.exercises,
  },
]

/**
 * Four photographic entry points. Each tile is one link, so the whole card is
 * the hit target and answers the press instantly (`.cbt-photo-tile`).
 */
export function FeaturedTiles() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" role="list">
      {TILES.map(({ to, label, sub, icon: Icon, image }) => (
        <li key={to} className="cbt-reveal">
          <Link
            to={to}
            className="cbt-photo-tile group flex aspect-[4/5] flex-col justify-between p-4 text-white sm:p-5"
          >
            <PhotoBackdrop image={image} />
            <span
              className="cbt-material flex h-10 w-10 items-center justify-center rounded-full text-slate-900"
              aria-hidden="true"
            >
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <span className="block">
              <span className="block text-lg font-semibold leading-tight [text-shadow:0_1px_12px_rgba(0,0,0,0.35)]">
                {label}
              </span>
              <span className="mt-1 flex items-center justify-between gap-2 text-xs text-white/90">
                <span className="truncate">{sub}</span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
