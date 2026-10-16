/**
 * @file AdminCounselorsPage — POM cho `/admin/counselors` (quản lý TVV).
 *
 * Source: `src/pages/AdminCounselorsPage.jsx` (cần đọc thêm nếu có logic
 * approve/decline đặc biệt — mặc định giả định dùng EditorialRow + button).
 *
 * Trong full-flow happy path, admin **không cần** approve counselor (vì
 * user yêu cầu đăng ký qua UI, không qua admin). Tuy nhiên, nếu BE yêu cầu
 * counselor phải `active` mới hiển thị trên `/client/counselors`, test sẽ
 * fail. Method `activateFirstPending` dùng để xử lý edge case đó.
 */

import { BasePage } from './base.page.js'

export class AdminCounselorsPage extends BasePage {
  async goto() {
    await this.page.goto('/admin/counselors')
    await this.expectLoaded(/\/admin\/counselors/, this.page.locator('h1, h2').first())
  }

  /**
   * Activate counselor đầu tiên có status `pending` (nếu có). Best-effort:
   *   - Tìm button "Duyệt" / "Kích hoạt" / "Approve" → click.
   *   - Nếu không có button phù hợp → return false (test vẫn chạy tiếp).
   */
  async approveFirstPending() {
    const approveBtn = this.page
      .getByRole('button', { name: /Duyệt|Kích hoạt|Approve|Activate/i })
      .first()
    const exists = await approveBtn.count()
    if (exists === 0) return false
    await approveBtn.click()
    await this.page.waitForTimeout(1_000)
    return true
  }
}
