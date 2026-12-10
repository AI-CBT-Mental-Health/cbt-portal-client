/**
 * @file IntakeGuard — bao ve route client can hoan thanh intake truoc.
 *
 * Flow: moi client moi dang ky PHAI lam intake (cau chuyen 5P) truoc khi xem
 * `/client/counselors` (matching can intake cua client lam input).
 *
 * Proxy: dung `GET /intake` lam dau hieu da lam intake. Truoc day dung
 * `profile` diem thang do — nhung bang hoi khong con la buoc bat buoc cua luong
 * intake, nen proxy do sai voi luong hien tai.
 *
 * KHONG fallback sang lich su bang hoi: co lich su screening khong
 * dong nghia voi da lam intake 5P. Matcher o BE van chan bang
 * `status: 'intake_required'`, nen bo fallback di se chi dung mot tin hieu.
 *
 * - Loading: hien LoadingScreen.
 * - User chua login hoac sai role: bo qua (RoleGuard ngoai cung da handle).
 * - User chua intake: Navigate /client/intake, ghi `state.from` de redirect lai.
 */
import { Navigate, useLocation } from 'react-router-dom'

import { LoadingScreen } from './LoadingScreen'

import { useClientDashboard } from '@/features/dashboard/data/useDashboard'
import { useMyIntake } from '@/features/intake/data/useIntake'

export function IntakeGuard({ children }) {
  const location = useLocation()
  const { isLoading, isError } = useClientDashboard()
  const { data: intakeData, isLoading: intakeLoading, isError: intakeError } = useMyIntake()

  if (isLoading || intakeLoading) return <LoadingScreen />

  // Loi BE / dashboard chua ready -> cho vao trang (fail-open). Matcher o BE
  // van chan bang `status: 'intake_required'`, nen dieu kien "da danh gia"
  // khong bi bo qua chi vi mang cham.
  if (isError || intakeError) return children

  // Co row intake -> da lam danh gia 5P.
  if (!intakeData?.intake) {
    return (
      <Navigate to="/client/intake" replace state={{ from: location.pathname + location.search }} />
    )
  }

  return children
}
