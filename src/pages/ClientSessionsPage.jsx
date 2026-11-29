import { Navigate, useSearchParams } from 'react-router-dom'

import { TherapyLearningPage } from './TherapyLearningPage'

export function ClientSessionsPage() {
  const [params] = useSearchParams()
  if (params.get('tab') === 'mine' || params.has('exerciseId')) {
    const next = new URLSearchParams(params)
    next.delete('tab')
    return <Navigate to={`/client/exercises${next.size ? `?${next}` : ''}`} replace />
  }
  return <TherapyLearningPage />
}
