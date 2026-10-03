/**
 * @file Design tokens — JS-side mirrors of CSS variables.
 * Dùng cho code JS cần reference timings / curves / breakpoints
 * (ví dụ: useScroll hook, JS animations, throttled event handlers).
 *
 * CSS source of truth: src/index.css @theme block.
 * Nếu sửa value nào bên CSS, sync ở đây.
 */

export const ANIMATION = {
  // milliseconds
  fast: 150,
  base: 250,
  slow: 400,
  pageEnter: 600,
  counterDuration: 2000,

  // cubic-bezier easing curves
  easing: {
    soft: 'cubic-bezier(0.075, 0.82, 0.165, 1)',     // 573 signature
    snap: 'cubic-bezier(0.4, 0, 0.2, 1)',            // material standard
    bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  },

  // scroll thresholds
  scroll: {
    navCollapse: 50,
    parallax: 200,
  },
}

export const BREAKPOINTS = {
  // mirrors Tailwind defaults (px)
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
}

export const COLORS = {
  // Brand palette (mirror of CSS @theme tokens)
  brand: {
    50: '#fdf2fb',
    100: '#fae3f6',
    300: '#eea3e0',
    500: '#dc8cdb',
    600: '#c463c4',
    700: '#a848a8',
  },
  secondary: {
    400: '#f6bf9f',
    500: '#eea07a',
  },
  risk: {
    low: '#10b981',
    medium: '#f59e0b',
    high: '#ef4444',
  },
  semantic: {
    success: '#22c55e',
    warning: '#eab308',
    danger: '#dc2626',
    info: '#0ea5e9',
  },
}

export const SHADOWS = {
  card: '0 1px 3px rgba(15, 23, 42, 0.04), 0 1px 2px rgba(15, 23, 42, 0.06)',
  cardHover: '0 12px 28px rgba(15, 23, 42, 0.08), 0 4px 8px rgba(15, 23, 42, 0.04)',
  glass: '0 4px 24px rgba(15, 23, 42, 0.06)',
  glowBrand: '0 8px 24px rgba(220, 140, 219, 0.28)',
  glowBrandHover: '0 12px 32px rgba(220, 140, 219, 0.4)',
  emergency: '0 8px 28px rgba(239, 68, 68, 0.18)',
}

export const RADIUS = {
  card: 16,
  pill: 9999,
  btn: 10,
}

export const GRADIENTS = {
  eduwell: 'linear-gradient(135deg, #dc8cdb 0%, #f6bf9f 100%)',
  brand: 'linear-gradient(-145deg, #dc8cdb 0%, #f6bf9f 100%)',
  heroWash:
    'linear-gradient(135deg, rgba(220, 140, 219, 0.08) 0%, rgba(246, 191, 159, 0.08) 100%)',
  ctaWash:
    'linear-gradient(135deg, rgba(220, 140, 219, 0.12) 0%, rgba(246, 191, 159, 0.12) 100%)',
  glass:
    'linear-gradient(135deg, var(--color-emerald) 0%, var(--color-gold) 100%)',
  emergency: 'linear-gradient(135deg, #fee2e2 0%, #fef3c7 100%)',
}

export const DESIGN_TOKENS = {
  ANIMATION,
  BREAKPOINTS,
  COLORS,
  SHADOWS,
  RADIUS,
  GRADIENTS,
}

export default DESIGN_TOKENS
