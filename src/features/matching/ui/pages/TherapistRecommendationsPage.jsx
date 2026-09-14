/**
 * Trang hiển thị danh sách therapist được gợi ý.
 *
 * Nhận intakeId từ URL, load recommendations từ BE (mock),
 * hiển thị danh sách TherapistMatchCard đã sort theo score.
 *
 * @page
 */
import { Sparkles, AlertTriangle, RefreshCw } from 'lucide-react'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import { useRecommendationsQuery, useStoredIntakeResult } from '../../data/matchingQueries'
import { SEVERITY_LABELS } from '../../domain/matching'
import { TherapistMatchCard } from '../components/TherapistMatchCard'

import { toast } from '@/app/providers/toastStore'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/**
 * Helper to read demographics synchronously from sessionStorage.
 * @returns {Object|null}
 */
function readDemographicsFromStorage() {
  try {
    const stored = sessionStorage.getItem('matching_demographics')
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

export default function TherapistRecommendationsPage() {
  const [searchParams] = useSearchParams()
  const intakeId = searchParams.get('intakeId')

  // Get stored data from sessionStorage (synchronous read)
  const { intakeResult, severityLabel } = useStoredIntakeResult()
  const demographics = useMemo(() => readDemographicsFromStorage(), [])

  // Query recommendations
  const patientData = useMemo(
    () => (demographics && intakeResult ? { demographics, intakeResult } : null),
    [demographics, intakeResult],
  )

  const {
    data: recommendations,
    isLoading,
    isError,
    error,
    refetch,
  } = useRecommendationsQuery(intakeId, patientData)

  // Handle book action (placeholder for EPIC 2)
  const handleBook = (therapist) => {
    toast.info(`Tính năng đặt lịch với ${therapist.fullName} đang được phát triển.`)
  }

  // No intakeId in URL
  if (!intakeId) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Không tìm thấy thông tin intake.</p>
            <Button className="mt-4" onClick={() => window.history.back()}>
              Quay lại
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Sparkles className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-2xl font-bold">Gợi ý Therapist</h1>
        <p className="mt-2 text-muted-foreground">
          Dựa trên thông tin bạn cung cấp, đây là những therapist phù hợp nhất với bạn
        </p>
      </div>

      {/* Severity info */}
      {intakeResult && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Kết quả đánh giá</CardTitle>
                <CardDescription>Mức độ triệu chứng của bạn</CardDescription>
              </div>
              <Badge
                variant={
                  intakeResult.severityLevel >= 3
                    ? 'destructive'
                    : intakeResult.severityLevel === 2
                      ? 'secondary'
                      : 'default'
                }
                className="text-sm"
              >
                {severityLabel}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {/* Risk flag warning */}
            {intakeResult.riskFlag && (
              <div className="mb-4 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="font-medium">Bạn có dấu hiệu của ý định tự hại</p>
                  <p className="mt-1">
                    Vui lòng liên hệ ngay đường dây hỗ trợ tâm lý: <strong>1800-xxxx</strong> hoặc
                    đến cơ sở y tế gần nhất.
                  </p>
                </div>
              </div>
            )}

            {/* Tags */}
            <div className="flex flex-wrap gap-2">
              <span className="text-sm text-muted-foreground">Phù hợp với:</span>
              {intakeResult.tags?.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-4 font-medium">Đang tìm kiếm therapist phù hợp...</p>
          <p className="text-sm text-muted-foreground">Hệ thống đang phân tích thông tin của bạn</p>
        </div>
      )}

      {/* Error state */}
      {isError && (
        <Card className="border-destructive/50">
          <CardContent className="py-8 text-center">
            <p className="text-destructive">
              {error?.message || 'Đã xảy ra lỗi khi tải gợi ý therapist'}
            </p>
            <Button className="mt-4" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Thử lại
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Recommendations list */}
      {recommendations && !isLoading && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Tìm thấy <strong>{recommendations.matches?.length || 0}</strong> therapist phù hợp
            </p>
            <Button variant="ghost" size="sm" onClick={() => refetch()}>
              <RefreshCw className="mr-1 h-4 w-4" />
              Làm mới
            </Button>
          </div>

          <div className="space-y-4">
            {recommendations.matches?.map((match) => (
              <TherapistMatchCard
                key={match.therapist.id}
                therapist={match.therapist}
                score={match.score}
                breakdown={match.breakdown}
                onBook={() => handleBook(match.therapist)}
              />
            ))}
          </div>

          {recommendations.matches?.length === 0 && (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">
                  Không tìm thấy therapist phù hợp với tiêu chí của bạn.
                </p>
                <Button className="mt-4" onClick={() => window.history.back()}>
                  Thử lại với thông tin khác
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Footer CTA */}
      <div className="text-center text-sm text-muted-foreground">
        <p>Bạn có thể làm lại bài khảo sát để nhận kết quả khác.</p>
        <Button variant="link" className="mt-1 text-primary" onClick={() => window.history.back()}>
          Quay lại và làm lại
        </Button>
      </div>
    </div>
  )
}
