/**
 * @file ErrorBoundary chuẩn React. Bắt mọi render error ở subtree và hiển thị
 * fallback UI. Đặt ở ngoài cùng trong provider tree (xem `src/app/App.jsx`).
 *
 * Có thể hook vào Sentry / logger ở `componentDidCatch` để tracking lỗi runtime.
 */
import { Component } from 'react'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    // Có thể hook vào Sentry / logger ở đây.
    console.error('[ErrorBoundary]', error, info)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.handleReset)
      }
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
          <h1 className="text-2xl font-semibold">Đã xảy ra lỗi</h1>
          <p className="text-[var(--color-muted)]">{this.state.error?.message}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="rounded-md border px-4 py-2 hover:bg-[var(--color-surface-2)]"
          >
            Thử lại
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
