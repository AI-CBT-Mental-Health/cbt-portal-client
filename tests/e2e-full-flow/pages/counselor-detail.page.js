/**
 * @file CounselorDetailPage — POM cho `/client/counselors/:id`.
 *
 * Source: `src/pages/CounselorDetailPage.jsx`.
 * Hiển thị: avatar + tên + title, bio, specialty, education, certifications,
 * price sidebar. CTA "Yêu cầu kết nối" mở drawer `RequestConnectionModal`.
 */

import { BasePage } from './base.page.js'
import { stepShot } from '../helpers/screenshot.js'

export class CounselorDetailPage extends BasePage {
  get requestButton() {
    // Source: <button onClick={() => setRequestOpen(true)}> — text "Yêu cầu kết nối".
    return this.page.getByRole('button', { name: /^Yêu cầu kết nối$/i })
  }
  get counselorName() {
    return this.page.locator('h1').first()
  }

  async goto(id) {
    await this.page.goto(`/client/counselors/${id}`)
    await this.expectLoaded(/\/client\/counselors\/[^/]+$/, this.requestButton)
  }

  /** Click "Yêu cầu kết nối" → drawer mở. */
  async openRequestModal({ flowName = '04-counselor-detail' } = {}) {
    await stepShot(this.page, flowName, '01-detail-loaded')
    await this.requestButton.click()
    // Drawer dùng `animate-drawer-in` (CSS animation ~300ms).
    await this.page.waitForTimeout(500)
  }
}
