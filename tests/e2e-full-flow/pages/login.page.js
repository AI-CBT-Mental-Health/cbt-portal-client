/**
 * @file LoginPage — POM cho `/login` (đăng nhập bằng email + password).
 *
 * Lưu ý:
 *   - Có 4 button "demo account" (Client/Therapist/Supervisor/Admin) tiện cho
 *     debug nhanh — KHÔNG dùng cho full-flow (vì user yêu cầu tạo account mới
 *     qua UI, không dùng seed). Method `loginAsDemo` chỉ dành cho smoke test
 *     hoặc debug khi cần login nhanh.
 *   - Form submit thành công → BE set cookie session + CSRF + redirect về
 *     dashboard role tương ứng.
 *
 * Selector strategy:
 *   - `getByLabel` cho email + password.
 *   - `getByRole('button', { name: 'Đăng nhập' })` cho submit.
 *   - `getByRole('button', { name: /^Client$|^Therapist$|.../ })` cho demo.
 */

import { BasePage } from './base.page.js'

const ROLE_HOME = {
  client: /\/client\/dashboard/,
  therapist: /\/therapist\/dashboard/,
  supervisor: /\/supervisor\/dashboard/,
  admin: /\/admin\/dashboard/,
}

export class LoginPage extends BasePage {
  get emailInput() {
    return this.page.getByLabel('Email')
  }
  get passwordInput() {
    return this.page.getByLabel('Mật khẩu')
  }
  get submitButton() {
    return this.page.getByRole('button', { name: 'Đăng nhập' })
  }
  get errorAlert() {
    return this.page.getByRole('alert')
  }
  demoButton(role) {
    // Demo buttons: "Client", "Therapist", "Supervisor", "Admin" (chữ đầu hoa).
    const capitalized = role.charAt(0).toUpperCase() + role.slice(1)
    return this.page.getByRole('button', { name: new RegExp(`^${capitalized}$`) })
  }

  async goto() {
    await this.page.goto('/login')
    await this.expectLoaded(/\/login$/, this.emailInput)
  }

  /**
   * Đăng nhập thật (qua form) — dùng cho full-flow khi user đã tạo account
   * trước đó qua UI.
   *
   * @param {string} email
   * @param {string} password
   * @param {'client'|'therapist'|'supervisor'|'admin'} expectedRole
   */
  async login(email, password, expectedRole) {
    await this.emailInput.fill(email)
    await this.passwordInput.fill(password)

    await Promise.all([
      this.page.waitForURL(ROLE_HOME[expectedRole], { timeout: 20_000 }),
      this.submitButton.click(),
    ])
  }

  /** Click 1 trong 4 demo account button (chỉ dùng cho smoke test). */
  async loginAsDemo(role) {
    await this.demoButton(role).click()
    await this.expectLoaded(ROLE_HOME[role], null)
  }
}
