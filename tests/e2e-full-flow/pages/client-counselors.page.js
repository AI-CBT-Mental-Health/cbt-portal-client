/**
 * @file ClientCounselorsPage — POM cho `/client/counselors` (danh sách + match).
 *
 * Source: `src/pages/ClientCounselorsPage.jsx`.
 * Layout: thẻ nổi bật cho người phù hợp nhất + danh sách inset grouped.
 * Mỗi counselor (cả thẻ nổi bật lẫn row) là 1 phần tử `data-testid="counselor-row"`
 * chứa link tới `/client/counselors/:id`.
 */

import { BasePage } from './base.page.js'
import { stepShot } from '../helpers/screenshot.js'

export class ClientCounselorsPage extends BasePage {
  async goto() {
    await this.page.goto('/client/counselors')
    await this.expectLoaded(/\/client\/counselors/, this.page.getByText(/Matching/))
  }

  /** Tất cả counselor rows trong danh sách. */
  get counselorRows() {
    return this.page.getByTestId('counselor-row')
  }

  /**
   * Click row đầu tiên (match score cao nhất) → đi tới `/client/counselors/:id`.
   */
  async openTopMatch() {
    const firstRow = this.counselorRows.first()
    await firstRow.locator('a').first().click()
    await this.expectLoaded(/\/client\/counselors\/[^/]+$/, this.page.getByText(/Giới thiệu/))
  }

  /**
   * Click row theo tên counselor.
   * @param {string} name
   */
  async openByName(name) {
    const row = this.counselorRows.filter({ hasText: name }).first()
    await row.locator('a').first().click()
    await this.expectLoaded(/\/client\/counselors\/[^/]+$/, null)
  }

  async screenshot({ flowName = '03-counselors' } = {}) {
    await stepShot(this.page, flowName, '01-counselors-list')
  }
}
