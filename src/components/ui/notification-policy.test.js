import { describe, expect, it } from 'vitest'

const sourceFiles = import.meta.glob('/src/**/*.{js,jsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const productFiles = Object.entries(sourceFiles).filter(
  ([path]) => !/\.(test|spec)\./.test(path),
)

describe('notification library policy', () => {
  it('does not use legacy toast stores, Sonner, or native browser alerts', () => {
    const violations = productFiles.filter(([, source]) => {
      // Ignore documentation blocks such as “ghi alert (...)”, not executable calls.
      const code = source.replace(/\/\*[\s\S]*?\*\//g, '')
      return /(?:from\s+['"][^'"]*(?:toastStore|sonner)|\b(?:window\.)?alert\s*\()/.test(code)
    }).map(([path]) => path)
    expect(violations).toEqual([])
  })
})
