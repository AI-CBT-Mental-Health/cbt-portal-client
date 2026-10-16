/**
 * @file Screenshot helper — chụp ảnh có tổ chức cho mỗi bước trong flow.
 *
 * Quy ước thư mục:
 *   artifacts/screenshots/<flow-name>/<NN-step-name>.png
 *
 * Mỗi ảnh full-page (cuộn toàn bộ) + đặt tên theo thứ tự bước để dễ ráp
 * thành video hoặc review. Function `step()` trả về đối tượng có cả `path`
 * để log + assert nếu cần.
 *
 * Ví dụ:
 *   const shot = await stepShot(page, '01-register-page');
 *   await expect(shot.path).toBeTruthy();
 */

import { mkdir } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// __dirname ESM không có sẵn khi chạy qua Playwright (config dùng CJS) —
// dùng fileURLToPath để tương thích cả 2.
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// `artifacts/screenshots/` tuyệt đối từ repo root.
// tests/e2e-full-flow/helpers/screenshot.js → ../../../artifacts/screenshots
const ARTIFACT_ROOT = join(__dirname, '..', '..', 'artifacts', 'screenshots')

/**
 * Chụp screenshot full-page tại 1 bước trong flow.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} flowName  Tên flow (vd: '01-client-onboarding') — tạo thư mục con.
 * @param {string} stepName  Tên bước (vd: 'register-form-filled') — đuôi file.
 * @param {object} [options]
 * @param {boolean} [options.fullPage=true] Cuộn toàn bộ page hay chỉ viewport.
 * @returns {Promise<{path: string, filename: string}>}
 */
export async function stepShot(page, flowName, stepName, options = {}) {
  const { fullPage = true } = options

  const dir = join(ARTIFACT_ROOT, flowName)
  await mkdir(dir, { recursive: true })

  // Zero-pad step name nếu bắt đầu bằng số (vd: '01', '02', ...) → sort đẹp.
  const safeName = stepName.replace(/[^a-zA-Z0-9-_]/g, '_')
  const filename = `${safeName}.png`
  const path = join(dir, filename)

  await page.screenshot({ path, fullPage })

  // Log ra stdout để user dễ theo dõi khi chạy headed.
  console.log(`[shot] ${flowName}/${filename}`)

  return { path, filename }
}

/** Đường dẫn tuyệt đối tới thư mục artifact (debug helper). */
export function artifactRoot() {
  return ARTIFACT_ROOT
}
