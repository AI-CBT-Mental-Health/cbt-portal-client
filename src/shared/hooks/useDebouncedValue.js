/**
 * @file Debounce một value (dùng cho search input / live filter).
 * @template T
 * @param {T} value
 * @param {number} delay ms
 * @returns {T}
 */
import { useEffect, useState } from 'react'

export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
