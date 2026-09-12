import { useParams } from 'react-router-dom'

import { useSessionQuery } from '../../data/sessionQueries'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LoadingScreen } from '@/shared/components/LoadingScreen'


/**
 * Trang tổng kết phiên - therapist view (placeholder).
 */
export default function SessionSummaryPage() {
  const { sessionId } = useParams()
  const { data: session, isLoading } = useSessionQuery(sessionId)

  if (isLoading) return <LoadingScreen />
  if (!session) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tổng kết phiên</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Phiên {session.id} có {session.messages.length} tin nhắn.
        </p>
        {/* TODO: render summary từ BE */}
      </CardContent>
    </Card>
  )
}
