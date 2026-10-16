/**
 * @file Dashboard pages — POM generic cho mọi `/<role>/dashboard`.
 *
 * Mỗi role có 1 dashboard riêng (ClientDashboardPage, TherapistDashboardPage,
 * ...). Class này cung cấp action chung: navigate, kiểm tra URL, screenshot.
 *
 * Các trang dashboard có pattern:
 *   - Heading lớn (serif).
 *   - Card thống kê (số liệu tổng quan).
 *   - Action items (link tới các trang con).
 *
 * Trong full-flow, dashboard chủ yếu dùng để:
 *   1. Xác nhận đã login đúng role.
 *   2. Navigate tới các trang con (counselors, chat, inbox, ...).
 *   3. Screenshot bằng chứng flow đã tới đây.
 */

import { BasePage } from './base.page.js'
import { stepShot } from '../helpers/screenshot.js'

const ROLE_HOME = {
  client: '/client/dashboard',
  therapist: '/therapist/dashboard',
  supervisor: '/supervisor/dashboard',
  admin: '/admin/dashboard',
}

export class DashboardPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {'client'|'therapist'|'supervisor'|'admin'} role
   */
  constructor(page, role) {
    super(page)
    this.role = role
  }

  get homeUrl() {
    return ROLE_HOME[this.role]
  }

  async goto() {
    await this.page.goto(this.homeUrl)
    await this.expectLoaded(new RegExp(`${this.homeUrl}$`), this.page.locator('h1, h2').first())
  }

  async screenshot({ flowName, name = 'dashboard' } = {}) {
    if (flowName) await stepShot(this.page, flowName, name)
  }
}
