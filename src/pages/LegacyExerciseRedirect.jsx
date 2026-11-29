import { Navigate } from 'react-router-dom'

export function LegacyExerciseRedirect() {
  return <Navigate to="/client/exercises" replace />
}
