import { RouterProvider } from 'react-router-dom'


import { QueryProvider } from './providers/QueryProvider'
import { router } from './router'

import { ToastContainer } from '@/app/providers/ToastContainer'
import { ErrorBoundary } from '@/core/errors/ErrorBoundary'

/**
 * Application root. Provider tree:
 * ErrorBoundary > QueryProvider > RouterProvider > ToastContainer
 */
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
