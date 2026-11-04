/**
 * @file RequestConnectionModal — POM cho drawer "Yêu cầu kết nối".
 *
 * Source: `src/features/connection-requests/ui/RequestConnectionModal.jsx`.
 *
 * Drawer chỉ xác nhận nguyện vọng kết nối — client KHÔNG nhập lời nhắn hay
 * khung giờ (giám sát viên là người xem hồ sơ và quyết định). Vì vậy form chỉ
 * có 1 CTA "Gửi yêu cầu"; sau khi gửi thành công hiện màn hình xác nhận với
 * nút "Xong".
 */

import { stepShot } from '../helpers/screenshot.js'

import { BasePage } from './base.page.js'

export class RequestConnectionModal extends BasePage {
  /** Drawer root — dùng `role="dialog"` để scope locator. */
  get dialog() {
    return this.page.getByRole('dialog')
  }
  get submitButton() {
    return this.dialog.getByRole('button', { name: /Gửi yêu cầu/i })
  }
  get successHeading() {
    return this.dialog.getByText(/Yêu cầu đã được gửi/i)
  }
  get doneButton() {
    // Nút "Xong" ở footer màn hình xác nhận (nút X trên header cũng tên "Đóng").
    return this.dialog.getByRole('button', { name: /^Xong$/i })
  }

  /**
   * Gửi yêu cầu. Sau khi submit → hiển thị màn hình xác nhận.
   *
   * @param {object} [opts]
   * @param {string} [opts.flowName]
   */
  async submit({ flowName = '04-counselor-detail' } = {}) {
    await stepShot(this.page, flowName, '02-modal-open')
    await this.submitButton.click()
    await this.successHeading.waitFor({ state: 'visible', timeout: 15_000 })
    await stepShot(this.page, flowName, '03-modal-success')
    await this.doneButton.click()
  }
}
