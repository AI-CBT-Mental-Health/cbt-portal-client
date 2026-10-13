/**
 * @file App root — Providers + Router. Mọi UI nghiệp vụ đã chuyển sang
 * public/*.html; React chỉ giữ shell (router + providers + toast + error
 * boundary).
 */
import { RouterProvider } from 'react-router-dom'

import { QueryProvider } from './providers/QueryProvider'
import { ToastContainer } from './providers/ToastContainer'
import { router } from './router'

import { ErrorBoundary } from '@/core/errors/ErrorBoundary'

export default function App() {
  return (
    <ErrorBoundary>
      <QueryProvider>
        <RouterProvider router={router} />
        <ToastContainer />
      </QueryProvider>
    </ErrorBoundary>
  )
}
