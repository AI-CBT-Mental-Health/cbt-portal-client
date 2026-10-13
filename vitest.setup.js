/**
 * Vitest setup — extends jest-dom matchers + mocks global.
 */
import '@testing-library/jest-dom/vitest'

// Mock matchMedia nếu component dùng (e.g. shadcn)
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  })
}