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
  // Healthcare Teal-Sage-Navy — clinical professional, calming, trustworthy
  brand: {
    50: '#e6f4f3',
    100: '#cce8e6',
    300: '#66b9b4',
    500: '#2D8B8B',
    600: '#237171',
    700: '#1a5a5a',
  },
  secondary: {
    400: '#8BCFB4',
    500: '#6db893',
  },
  risk: {
    low: '#6db893',
    medium: '#d4a574',
    high: '#ef4444',
  },
  semantic: {
    success: '#6db893',
    warning: '#d4a574',
    danger: '#dc2626',
    info: '#0EA5E9',
  },
}

export const SHADOWS = {
  card: '0 1px 3px rgba(15, 42, 71, 0.04), 0 1px 2px rgba(15, 42, 71, 0.06)',
  cardHover: '0 12px 28px rgba(15, 42, 71, 0.08), 0 4px 8px rgba(15, 42, 71, 0.04)',
  glass: '0 4px 24px rgba(15, 42, 71, 0.06)',
  glowBrand: '0 8px 24px rgba(45, 139, 139, 0.28)',
  glowBrandHover: '0 12px 32px rgba(45, 139, 139, 0.4)',
  emergency: '0 8px 28px rgba(239, 68, 68, 0.18)',
}

export const RADIUS = {
  card: 16,
  pill: 9999,
  btn: 10,
}

export const GRADIENTS = {
  eduwell: 'linear-gradient(135deg, #2D8B8B 0%, #8BCFB4 100%)',
  brand: 'linear-gradient(-145deg, #2D8B8B 0%, #8BCFB4 100%)',
  heroWash:
    'linear-gradient(135deg, rgba(45, 139, 139, 0.06) 0%, rgba(139, 207, 180, 0.06) 100%)',
  ctaWash:
    'linear-gradient(135deg, rgba(45, 139, 139, 0.10) 0%, rgba(139, 207, 180, 0.10) 100%)',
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
