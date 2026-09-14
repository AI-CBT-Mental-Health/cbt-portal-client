/**
 * Badge hiển thị điểm matching %.
 *
 * Màu sắc thay đổi theo mức độ:
 * - >= 80: Xanh lá (Excellent)
 * - >= 60: Xanh dương (Good)
 * - >= 40: Vàng (Fair)
 * - < 40: Đỏ (Low)
 *
 * @component
 * @param {Object} props
 * @param {number} props.score - Điểm matching (0-100)
 * @param {'sm'|'md'|'lg'} [props.size='md'] - Kích thước badge
 * @param {boolean} [props.showLabel=false] - Hiển thị nhãn "Matching"
 */
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const SCORE_CONFIG = {
  excellent: {
    min: 80,
    color:
      'bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-200 dark:border-green-800',
    label: 'Xuất sắc',
  },
  good: {
    min: 60,
    color:
      'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900 dark:text-blue-200 dark:border-blue-800',
    label: 'Tốt',
  },
  fair: {
    min: 40,
    color:
      'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900 dark:text-yellow-200 dark:border-yellow-800',
    label: 'Khá',
  },
  low: {
    min: 0,
    color:
      'bg-red-100 text-red-800 border-red-200 dark:bg-red-900 dark:text-red-200 dark:border-red-800',
    label: 'Thấp',
  },
}

function getScoreLevel(score) {
  if (score >= SCORE_CONFIG.excellent.min) return 'excellent'
  if (score >= SCORE_CONFIG.good.min) return 'good'
  if (score >= SCORE_CONFIG.fair.min) return 'fair'
  return 'low'
}

const SIZE_CLASSES = {
  sm: 'text-xs px-1.5 py-0.5',
  md: 'text-sm px-2 py-1',
  lg: 'text-base px-3 py-1.5',
}

/**
 * MatchScoreBadge Component
 */
export function MatchScoreBadge({ score, size = 'md', showLabel = false }) {
  const level = getScoreLevel(score)
  const config = SCORE_CONFIG[level]

  return (
    <Badge
      variant="outline"
      className={cn('font-semibold border-2', config.color, SIZE_CLASSES[size])}
    >
      {showLabel && <span className="mr-1">{config.label}</span>}
      {score}%
    </Badge>
  )
}
