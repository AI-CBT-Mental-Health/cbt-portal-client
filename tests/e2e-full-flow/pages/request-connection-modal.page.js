/**
 * @file RequestConnectionModal — POM cho drawer "Yêu cầu kết nối".
 *
 * Source: `src/features/connection-requests/ui/RequestConnectionModal.jsx`.
 * Form: 1 textarea "lời nhắn" + 1 input datetime-local "lịch đề xuất" +
 * button "Gửi yêu cầu". Khi submit thành công → hiện màn hình success với
 * nút "Đóng".
 */

import { BasePage } from './base.page.js'
import { stepShot } from '../helpers/screenshot.js'

export class RequestConnectionModal extends BasePage {
  /** Drawer root — dùng `role="dialog"` để scope locator. */
  get dialog() {
    return this.page.getByRole('dialog')
  }
  get messageTextarea() {
    return this.dialog.locator('textarea').first()
  }
  get proposedAtInput() {
    return this.dialog.locator('input[type="datetime-local"]').first()
  }
  get submitButton() {
    return this.dialog.getByRole('button', { name: /Gửi yêu cầu/i })
  }
  get successHeading() {
    return this.dialog.getByText(/Đã gửi yêu cầu/i)
  }
  get closeButton() {
    return this.dialog.getByRole('button', { name: /^Đóng$/i })
  }

  /**
   * Gửi yêu cầu. Sau khi submit → hiển thị success.
   *
   * @param {object} [opts]
   * @param {string} [opts.message]  Lời nhắn tùy chọn.
   * @param {string} [opts.proposedAt]  ISO date string cho lịch đề xuất.
   * @param {string} [opts.flowName]
   */
  async submit({ message, proposedAt, flowName = '04-counselor-detail' } = {}) {
    if (message) await this.messageTextarea.fill(message)
    if (proposedAt) {
      // Input datetime-local cần format `YYYY-MM-DDTHH:mm`.
      const dt = new Date(proposedAt)
      const local = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}T${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`
      await this.proposedAtInput.fill(local)
    }
    await stepShot(this.page, flowName, '02-modal-filled')
    await this.submitButton.click()
    await this.successHeading.waitFor({ state: 'visible', timeout: 15_000 })
    await stepShot(this.page, flowName, '03-modal-success')
    await this.closeButton.click()
  }
}
