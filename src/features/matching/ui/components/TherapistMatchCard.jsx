/**
 * Card hiển thị thông tin 1 therapist được matching.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.therapist - Thông tin therapist
 * @param {number} props.score - Điểm matching
 * @param {Object} props.breakdown - Chi tiết điểm từng yếu tố
 * @param {() => void} [props.onBook] - Callback khi nhấn "Đặt lịch"
 * @param {'primary'|'secondary'} [props.variant='primary'] - Biến thể card
 */
import { Star, GraduationCap, Clock, Users, Award } from 'lucide-react'

import { MatchScoreBadge } from './MatchScoreBadge'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'

/**
 * Format years of experience
 * @param {number} years
 * @returns {string}
 */
function formatExperience(years) {
  if (years < 1) return 'Dưới 1 năm'
  if (years === 1) return '1 năm'
  return `${years} năm`
}

/**
 * TherapistMatchCard Component
 */
export function TherapistMatchCard({ therapist, score, breakdown, onBook, variant = 'primary' }) {
  return (
    <Card className={variant === 'secondary' ? 'border-muted' : ''}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className="relative">
              {therapist.avatarUrl ? (
                <img
                  src={therapist.avatarUrl}
                  alt={therapist.fullName}
                  className="h-14 w-14 rounded-full object-cover ring-2 ring-background"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-xl font-medium text-primary">
                  {therapist.fullName.charAt(0)}
                </div>
              )}
            </div>

            {/* Info */}
            <div>
              <h3 className="font-semibold leading-tight">{therapist.fullName}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {/* Rating */}
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                  <span className="font-medium text-foreground">{therapist.rating.toFixed(1)}</span>
                </div>
                {/* Experience */}
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>{formatExperience(therapist.expYears)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Match Score */}
          <div className="text-right">
            <MatchScoreBadge score={score} size="lg" showLabel />
          </div>
        </div>

        {/* Specialty tags */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {therapist.specialty.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Bio */}
        {therapist.bio && (
          <p className="text-sm text-muted-foreground line-clamp-2">{therapist.bio}</p>
        )}

        {/* Details */}
        <div className="grid grid-cols-2 gap-2 text-sm">
          {/* Age groups */}
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users className="h-4 w-4" />
            <span>Độ tuổi: {therapist.servedAgeGroups.join(', ')}</span>
          </div>
          {/* Gender */}
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>
              {therapist.gender === 'male' ? 'Nam' : therapist.gender === 'female' ? 'Nữ' : 'Khác'}
            </span>
          </div>
        </div>

        {/* Score breakdown (collapsible) */}
        {breakdown && (
          <details className="group">
            <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
              Xem chi tiết điểm matching
            </summary>
            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 rounded-lg bg-muted/50 p-2 text-xs">
              <div>Chuyên môn</div>
              <div className="font-medium">{Math.round(breakdown.specialtyOverlap * 100)}%</div>
              <div>Kinh nghiệm</div>
              <div className="font-medium">{Math.round(breakdown.experienceFit * 100)}%</div>
              <div>Độ tuổi</div>
              <div className="font-medium">{Math.round(breakdown.ageCompat * 100)}%</div>
              <div>Giới tính</div>
              <div className="font-medium">{Math.round(breakdown.genderPref * 100)}%</div>
              <div>Đánh giá</div>
              <div className="font-medium">{Math.round(breakdown.ratingNorm * 100)}%</div>
            </div>
          </details>
        )}

        {/* Action */}
        <div className="flex gap-2 pt-2">
          <Button className="flex-1" onClick={onBook}>
            Đặt lịch
          </Button>
          <Button variant="outline" className="flex-1">
            Xem hồ sơ
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
