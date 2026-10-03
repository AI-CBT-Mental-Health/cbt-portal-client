/**
 * @file Utility helpers - chỉ giữ `cn` (clsx + tailwind-merge) để gộp class
 * có điều kiện. Dùng bởi ErrorBoundary, LoadingScreen, ToastContainer.
 */
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Gộp className có điều kiện + merge Tailwind utilities (override class trùng).
 *
 * @param  {...import('clsx').ClassValue} inputs
 * @returns {string}
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}