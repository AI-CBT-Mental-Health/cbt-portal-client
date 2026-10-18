/**
 * @file IntakeGuard — bao ve route client can hoan thanh intake truoc.
 *
 * Flow: moi client moi dang ky PHAI lam PHQ-9 intake truoc khi xem
 * `/client/counselors` (matching can PHQ-9 score lam input). Neu chua
 * intake -> redirect `/client/intake`.
 *
 * Proxy: dung `profile.phq9Score != null` (tra ve tu `GET /dashboard/client`)
 * lam dau hieu da lam intake. Day la proxy gan nhat vi BE chua co
 * `intakeCompletedAt` field. Neu sau them field moi chi can sua hook.
 *
 * Fallback: mot so client (vi du `demo-client` seed thuong) co the co
 * assessment trong `phq9History` nhung chua co row `client_profiles` → API
 * dashboard tra `profile = null`. Check `phq9History.length > 0` lam
 * fallback de khong redirect loop user da co assessment that su.
 *
 * - Loading: hien LoadingScreen.
 * - User chua login hoac sai role: bo qua (RoleGuard ngoai cung da handle).
 * - User chua intake: Navigate /client/intake, ghi `state.from` de redirect lai.
 */
import { Navigate, useLocation } from 'react-router-dom'

import { LoadingScreen } from './LoadingScreen'

import { useClientDashboard } from '@/features/dashboard/data/useDashboard'


export function IntakeGuard({ children }) {
  const location = useLocation()
  const { data, isLoading, isError } = useClientDashboard()

  if (isLoading) return <LoadingScreen />

  // Loi BE / dashboard chua ready -> cho vao trang (fail-open), RoleGuard
  // ngoai cung van check role.
  if (isError) return children

  const profile = data?.profile
  const phq9Score = profile?.phq9Score
  const phq9History = data?.phq9History
  // Co profile + score → da intake. Hoac khong co profile nhung da co
  // assessment trong lich su → cung da tung lam PHQ-9 (truong hop seed user).
  const hasIntake =
    (phq9Score != null && phq9Score !== undefined) ||
    (Array.isArray(phq9History) && phq9History.length > 0)

  if (!hasIntake) {
    return (
      <Navigate
        to="/client/intake"
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  }

  return children
}
