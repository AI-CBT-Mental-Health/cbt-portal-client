/**
 * @file homeImages — single source of truth for marketing photography.
 *
 * Every image here is CC0 (StockSnap), fetched by
 * `tools/fetch-home-images.mjs` and converted to WebP by
 * `tools/optimize-home-images.mjs`. Total payload ~485 KB for the whole
 * home page, so photography never blows the marketing bundle budget.
 *
 * Usage:
 *   <img src={homeImages['service-therapy'].src} ... />
 *
 * The `width`/`height` are the true intrinsic size of the WebP file, so always
 * pass them to `<img>` to reserve the box and avoid layout shift.
 */

/** @typedef {{ src: string, width: number, height: number, alt: string, bytes: number }} HomeImage */

/** @type {Record<string, HomeImage>} */
export const homeImages = {
  'service-therapy': {
    src: '/images/home/service-therapy.webp',
    width: 800,
    height: 533,
    alt: 'Tham vấn viên đang trò chuyện 1-1 với thân chủ trong phòng trị liệu',
    bytes: 29901,
  },
  'service-ai-chat': {
    src: '/images/home/service-ai-chat.webp',
    width: 800,
    height: 533,
    alt: 'Người dùng trò chuyện với trợ lý ảo tâm lý trên điện thoại',
    bytes: 35226,
  },
  'service-assessment': {
    src: '/images/home/service-assessment.webp',
    width: 800,
    height: 533,
    alt: 'Người dùng làm bài đánh giá sức khỏe tinh thần tại nhà',
    bytes: 10547,
  },
  'service-exercises': {
    src: '/images/home/service-exercises.webp',
    width: 800,
    height: 533,
    alt: 'Bài tập nhật ký suy nghĩ CBT trong sổ tay',
    bytes: 13926,
  },
  'step-1-register': {
    src: '/images/home/step-1-register.webp',
    width: 640,
    height: 400,
    alt: 'Người dùng đăng ký tài khoản trên điện thoại',
    bytes: 6144,
  },
  'step-2-assess': {
    src: '/images/home/step-2-assess.webp',
    width: 640,
    height: 427,
    alt: 'Người dùng làm bài đánh giá sức khỏe tinh thần',
    bytes: 14234,
  },
  'step-3-match': {
    src: '/images/home/step-3-match.webp',
    width: 640,
    height: 427,
    alt: 'Tham vấn viên đồng hành cùng thân chủ',
    bytes: 21811,
  },
  'step-4-heal': {
    src: '/images/home/step-4-heal.webp',
    width: 640,
    height: 427,
    alt: 'Người dùng tĩnh tâm thực hành thiền',
    bytes: 8908,
  },
  'hero-counselor': {
    src: '/images/home/hero-counselor.webp',
    width: 960,
    height: 540,
    alt: 'Đội ngũ tham vấn viên đồng hành cùng bạn',
    bytes: 65434,
  },
  'atmosphere-calm': {
    src: '/images/home/atmosphere-calm.webp',
    width: 960,
    height: 640,
    alt: 'Không gian tĩnh tâm cho buổi trị liệu',
    bytes: 177893,
  },
  'atmosphere-plants': {
    src: '/images/home/atmosphere-plants.webp',
    width: 960,
    height: 640,
    alt: 'Ánh sáng tự nhiên trong không gian trị liệu',
    bytes: 112230,
  },
  'atmosphere-plants-2': {
    src: '/images/home/atmosphere-plants-2.jpg',
    width: 960,
    height: 720,
    alt: 'Phòng khách nhiều cây xanh — không gian tĩnh tâm',
    bytes: 549520,
  },
  'atmosphere-cozy': {
    src: '/images/home/atmosphere-cozy.jpg',
    width: 960,
    height: 720,
    alt: 'Phòng khách cozy với sofa và bàn cà phê — bầu không khí chữa lành',
    bytes: 426767,
  },
}

/**
 * Resolve an image by key with a safe fallback, so a missing asset degrades to
 * a neutral block instead of a broken-image icon.
 *
 * @param {keyof typeof homeImages | string} key
 * @returns {HomeImage}
 */
export function getHomeImage(key) {
  return (
    homeImages[key] || {
      src: '',
      width: 800,
      height: 533,
      alt: '',
      bytes: 0,
    }
  )
}
