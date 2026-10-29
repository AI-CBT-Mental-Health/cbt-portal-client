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
    soft: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    snap: 'cubic-bezier(0.4, 0, 0.2, 1)',
    spring: 'cubic-bezier(0.34, 1.2, 0.64, 1)',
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
  // One accent (brand) on Apple neutral greys.
  brand: {
    50: '#eef8fa',
    100: '#d3eef2',
    300: '#6cc4d1',
    500: '#0b93a6',
    600: '#007c8c',
    700: '#006674',
  },
  secondary: {
    400: '#4cc46e',
    500: '#34c759',
  },
  risk: {
    low: '#34c759',
    medium: '#ff9f0a',
    high: '#ff3b30',
  },
  semantic: {
    success: '#34c759',
    warning: '#ff9f0a',
    danger: '#d70015',
    info: '#0071e3',
  },
}

export const SHADOWS = {
  card: '0 1px 2px rgba(0, 0, 0, 0.04), 0 4px 16px rgba(0, 0, 0, 0.04)',
  cardHover: '0 2px 8px rgba(0, 0, 0, 0.04), 0 12px 32px rgba(0, 0, 0, 0.08)',
  glass: '0 8px 32px rgba(0, 0, 0, 0.08)',
  emergency: '0 4px 16px rgba(215, 0, 21, 0.12)',
}

export const RADIUS = {
  card: 20,
  pill: 9999,
  btn: 12,
}

export const DESIGN_TOKENS = {
  ANIMATION,
  BREAKPOINTS,
  COLORS,
  SHADOWS,
  RADIUS,
}

export default DESIGN_TOKENS
