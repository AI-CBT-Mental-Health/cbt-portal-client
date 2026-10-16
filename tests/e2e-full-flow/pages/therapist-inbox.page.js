/**
 * @file TherapistInboxPage — POM cho `/therapist/inbox` (hộp thư yêu cầu).
 *
 * Source: `src/pages/TherapistInboxPage.jsx`.
 * 2 tab: "Yêu cầu mới" (pending) | "Lịch sử".
 * Trong tab pending, mỗi request là 1 row trong EditorialRowList, có 2 button
 * inline: "Chấp nhận" | "Từ chối".
 *
 * Click "Chấp nhận" → modal AcceptConfirmModal → confirm → thread chat tạo.
 * Click "Từ chối" → modal DeclineReasonModal → nhập lý do → submit.
 */

import { BasePage } from './base.page.js'
import { stepShot } from '../helpers/screenshot.js'

export class TherapistInboxPage extends BasePage {
  get tabPending() {
    return this.page.getByRole('tab', { name: /Yêu cầu mới/i })
  }
  get tabHistory() {
    return this.page.getByRole('tab', { name: /Lịch sử/i })
  }

  async goto() {
    await this.page.goto('/therapist/inbox')
    await this.expectLoaded(/\/therapist\/inbox/, this.tabPending)
  }

  /**
   * Mở tab "Yêu cầu mới" (mặc định) → trả về danh sách request rows.
   */
  async getPendingRows() {
    await this.tabPending.click()
    // EditorialRow → button row.
    return this.page.locator('[role="tabpanel"] button').filter({ hasText: /Chấp nhận|Từ chối/ })
  }

  /**
   * Chấp nhận request đầu tiên trong tab pending.
   * Sau khi accept → modal xác nhận → confirm → row biến mất (chuyển sang tab history).
   */
  async acceptFirst({ flowName = '06-therapist-inbox' } = {}) {
    await stepShot(this.page, flowName, '01-inbox-pending')
    const acceptBtns = this.page.getByRole('button', { name: /^Chấp nhận$/i })
    await acceptBtns.first().click()
    // Modal "Xác nhận chấp nhận" — confirm button.
    const confirmBtn = this.page.getByRole('button', { name: /Xác nhận|Chấp nhận yêu cầu/i }).last()
    await confirmBtn.click()
    // Đợi row biến mất hoặc toast success — heuristic: đợi 2s cho animation.
    await this.page.waitForTimeout(2_000)
    await stepShot(this.page, flowName, '02-after-accept')
  }
}
