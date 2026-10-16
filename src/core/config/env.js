/**
 * @file Environment configuration. Validate .env tại startup bằng Zod để
 * fail-fast thay vì để undefined env trượt qua và crash ở runtime.
 */
import { z } from 'zod'

/**
 * Chuẩn hoá base URL: bỏ dấu `/` ở cuối.
 * `http://localhost:3000/api/v1/` và `http://localhost:3000/api/v1` phải cho
 * cùng kết quả, nếu không axios sẽ ghép thành `//health` và 404.
 *
 * @param {string} value
 * @returns {string}
 */
function normalizeBaseUrl(value) {
  return value.replace(/\/+$/, '')
}

const envSchema = z.object({
  MODE: z.enum(['development', 'production', 'test']).default('development'),
  /**
   * Base URL của BE. Phải khớp `API_PREFIX` của api-cbt-portal-client
   * (mặc định `/api/v1`).
   *
   * `VITE_API_BASE_URL` là tên cũ vẫn còn trong một số script — giữ làm alias
   * để không âm thầm rơi về `/api` (gốc rễ của bug baseURL sai trước đây).
   */
  VITE_API_URL: z.string().url().optional(),
  VITE_API_BASE_URL: z.string().url().optional(),
  VITE_FIREBASE_API_KEY: z.string().optional(),
  VITE_FIREBASE_AUTH_DOMAIN: z.string().optional(),
  VITE_FIREBASE_PROJECT_ID: z.string().optional(),
  VITE_CLOUDINARY_CLOUD_NAME: z.string().min(1).default('placeholder-cloud'),
})

/** @type {z.infer<typeof envSchema>} */
export const env = envSchema.parse(import.meta.env)

/** Quick flags */
export const isDev = env.MODE === 'development'
export const isProd = env.MODE === 'production'

/**
 * Cloudinary cloud name (public). Dùng để build delivery URL ở FE khi cần
 * hiển thị asset public (không phải từ upload API).
 */
export const cloudinaryCloudName = env.VITE_CLOUDINARY_CLOUD_NAME

/**
 * Base URL dùng cho mọi request.
 * Ưu tiên `VITE_API_URL`, fallback `VITE_API_BASE_URL`, cuối cùng mới dùng
 * `/api/v1` tương đối (để dùng được với reverse proxy cùng origin).
 *
 * @type {string}
 */
export const apiBaseUrl = normalizeBaseUrl(
  env.VITE_API_URL || env.VITE_API_BASE_URL || '/api/v1',
)
