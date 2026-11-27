import { Navigate, useLocation, useParams } from 'react-router-dom'

import { TherapyLearningPage } from './TherapyLearningPage'

export function LegacyCurriculumRedirect() {
  const { courseId } = useParams()
  const { search } = useLocation()
  return (
    <Navigate
      to={`/client/sessions${courseId ? `/courses/${encodeURIComponent(courseId)}` : ''}${search}`}
      replace
    />
  )
}

export function ClientCurriculumPage() {
  return <TherapyLearningPage />
}
