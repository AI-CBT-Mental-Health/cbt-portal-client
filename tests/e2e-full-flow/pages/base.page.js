/**
 * @file BasePage — class cha cho tất cả Page Object Model.
 *
 * Pattern POM (Page Object Model):
 *   - Mỗi page của app = 1 class chứa:
 *       + locators  (chỉ định nghĩa 1 lần, dùng nhiều nơi)
 *       + actions   (fillForm, clickSubmit, ...)
 *       + assertions (URL đúng, element visible, ...)
 *   - Test chỉ gọi method, không đụng vào selector → khi UI đổi chỉ sửa 1 chỗ.
 *
 * Convention:
 *   - Class name = `<PageName>Page` (vd: `RegisterPage`, `ClientIntakePage`).
 *   - Method `goto()` = navigate tới URL của page.
 *   - Method `expectLoaded()` = verify page đã render (URL match + element signature).
 *   - Các method khác = user action cụ thể (vd: `fillRegistrationForm`, `submitPhq9`).
 *
 * Lưu ý kỹ thuật:
 *   - `this.page` được truyền từ constructor → dùng được mọi API của Playwright Page.
 *   - Không throw error trong constructor (chỉ new + goto sau).
 *   - Locator ưu tiên `getByRole` / `getByLabel` / `getByText` (accessibility-first).
 *     Chỉ fallback `locator('css')` khi không có role/label rõ ràng.
 */

export class BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page
  }

  /**
   * Đợi page load xong: chờ URL match + 1 element signature (override ở subclass).
   * Override nếu page có element signature rõ ràng (vd: heading chính).
   *
   * @param {string|RegExp} urlPattern  URL mong đợi (substring match).
   * @param {import('@playwright/test').Locator} signatureElement  Element đặc trưng.
   */
  async expectLoaded(urlPattern, signatureElement) {
    if (urlPattern) {
      await this.page.waitForURL(urlPattern, { timeout: 15_000 })
    }
    if (signatureElement) {
      await signatureElement.waitFor({ state: 'visible', timeout: 15_000 })
    }
  }

  /** Click + đợi navigation tới URL pattern (wrapper tiện dụng). */
  async clickAndWait(selector, urlPattern) {
    await Promise.all([
      this.page.waitForURL(urlPattern, { timeout: 15_000 }),
      this.page.locator(selector).click(),
    ])
  }

  /** Điền input bằng `getByLabel` (accessibility-first). */
  async fillByLabel(label, value) {
    await this.page.getByLabel(label, { exact: false }).fill(value)
  }
}
