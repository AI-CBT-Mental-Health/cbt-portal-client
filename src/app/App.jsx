/**
 * @file App root — Providers + Router. Mọi UI nghiệp vụ đã chuyển sang
 * public/*.html; React chỉ giữ shell (router + providers + toast + error
 * boundary).
 *
 * Bridge handout service: catalog schema (form fields, validation) do
 * counselor/admin tao tren server, FE doc qua `useHandouts()`. Sau khi load
 * xong, wrap thanh `HandoutService` roi inject vao `setHandoutService(...)`
 * de `executeHandout`, `generateRubric` co schema de validate va cham diem.
 *
 * Khi wire chay 1 lan global o day:
 *  - Moi component goi `executeHandout(...)` deu co schema.
 *  - Khong can wire o tung page (tranh loi quen).
 *  - Khi server them schema moi, query tu refetch va service tu cap nhat
 *    (vi closure trong `setHandoutService` set bien module-level moi lan).
 */
import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'

import { QueryProvider } from './providers/QueryProvider'
import { ToastContainer } from './providers/ToastContainer'
import { router } from './router'

import { ErrorBoundary } from '@/core/errors/ErrorBoundary'
import { useHandouts } from '@/features/handouts/data/useHandouts'
import {
  setHandoutService,
  createHandoutServiceFromList,
} from '@/features/treatment/domain/handouts'

/**
 * Bridge component — chi render children, khong tao DOM. Wire handout
 * service ngay khi `useHandouts()` tra ve data.
 */
function HandoutServiceBridge({ children }) {
  const { data } = useHandouts()
  useEffect(() => {
    const list = data?.handouts || []
    if (list.length === 0) {
      // Chua load xong hoac BE chua seed → set service rong, engine tra null.
      setHandoutService(createHandoutServiceFromList([]))
      return
    }
    setHandoutService(createHandoutServiceFromList(list))
  }, [data])
  return children
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryProvider>
        <HandoutServiceBridge>
          <RouterProvider router={router} />
          <ToastContainer />
        </HandoutServiceBridge>
      </QueryProvider>
    </ErrorBoundary>
  )
}