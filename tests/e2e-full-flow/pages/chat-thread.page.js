/**
 * @file ChatThread POM — dùng cho cả client (chat với counselor) và counselor
 *       (chat với client). Cả 2 dùng chung component `ChatThread` (xem
 *       `src/features/chat/ui/ChatThread.jsx`).
 *
 * Selector chính:
 *   - Composer textarea (`<textarea>` đầu tiên trong composer).
 *   - Send button: `<button title="Gửi">` (icon Send từ lucide-react).
 *   - Message bubble: chứa text trong div có class phân biệt người gửi.
 *
 * Đặc biệt về real-time:
 *   - WebSocket tự đẩy message mới → test KHÔNG cần refresh.
 *   - Đợi message hiển thị bằng `expect(locator).toContainText(text)`.
 */

import { BasePage } from './base.page.js'
import { stepShot } from '../helpers/screenshot.js'

export class ChatThreadPage extends BasePage {
  get composer() {
    // Source: <textarea> trong composer (chỉ có 1 textarea trong thread).
    return this.page.locator('textarea[placeholder*="Nhập tin nhắn"]')
  }
  get sendButton() {
    return this.page.locator('button[title="Gửi"]')
  }

  /**
   * Navigate tới thread theo threadId. URL pattern:
   *   /client/chat/:threadId      (cho client)
   *   /therapist/chat/:threadId  (cho counselor)
   *
   * @param {string} pathPrefix  '/client' hoặc '/therapist'.
   * @param {string} threadId
   */
  async gotoThread(pathPrefix, threadId) {
    await this.page.goto(`${pathPrefix}/chat/${threadId}`)
    // Composer có thể chưa mount ngay nếu đang load thread — đợi.
    await this.composer.waitFor({ state: 'visible', timeout: 20_000 })
  }

  /**
   * Gửi 1 message. Enter (không Shift) cũng gửi được — dùng button cho chắc.
   *
   * @param {string} text
   */
  async sendMessage(text) {
    await this.composer.fill(text)
    await this.sendButton.click()
    // Message vừa gửi có hiển thị ngay (optimistic update).
    await this.composer.fill('') // textarea clear sau send
  }

  /**
   * Đợi 1 message có text xuất hiện (dùng để assert tin nhắn từ user khác
   * qua real-time WebSocket).
   *
   * @param {string} text  Substring của nội dung.
   * @param {object} [opts]
   * @param {number} [opts.timeout=15_000]
   */
  async expectMessage(text, { timeout = 15_000 } = {}) {
    // Message bubble có text xuất hiện trong thread list.
    await this.page
      .locator('text=/' + text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/')
      .first()
      .waitFor({ state: 'visible', timeout })
  }

  async screenshot({ flowName, name = 'chat' } = {}) {
    if (flowName) await stepShot(this.page, flowName, name)
  }
}
