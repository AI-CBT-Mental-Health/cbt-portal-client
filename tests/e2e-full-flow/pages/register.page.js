/**
 * @file RegisterPage — POM cho `/register` (tạo client hoặc therapist qua UI).
 *
 * Lưu ý:
 *   - Form `/register` dùng `react-hook-form` + `zod` validation.
 *   - Email phải là RFC 5322 hợp lệ (zod 4 chấp nhận).
 *   - Password yêu cầu: 8+ ký tự, có chữ hoa, chữ thường, số.
 *   - Khi chọn role = `therapist` → tự động hiện field "Chuyên môn".
 *   - Submit thành công → BE tạo user + auto-login + redirect về dashboard role.
 *
 * Selector strategy:
 *   - `getByLabel` cho input có `<Label>` (đã có sẵn trong source).
 *   - `getByRole('combobox')` cho `<Select role>` (Radix UI).
 *   - `getByRole('button', { name: 'Đăng ký' })` cho submit.
 */

import { BasePage } from './base.page.js'

export class RegisterPage extends BasePage {
  // ─── Locators ────────────────────────────────────────────────────
  get fullNameInput() {
    return this.page.getByLabel('Họ và tên')
  }
  get emailInput() {
    return this.page.getByLabel('Email')
  }
  get roleCombobox() {
    return this.page.getByLabel('Vai trò')
  }
  get specialtyInput() {
    return this.page.getByLabel('Chuyên môn')
  }
  get passwordInput() {
    return this.page.getByLabel('Mật khẩu', { exact: true })
  }
  get confirmPasswordInput() {
    return this.page.getByLabel('Xác nhận mật khẩu')
  }
  get submitButton() {
    return this.page.getByRole('button', { name: 'Đăng ký' })
  }
  get errorAlert() {
    return this.page.getByRole('alert')
  }

  // ─── Navigation ──────────────────────────────────────────────────
  async goto() {
    await this.page.goto('/register')
    await this.expectLoaded(/\/register$/, this.fullNameInput)
  }

  // ─── Actions ─────────────────────────────────────────────────────

  /**
   * Điền và submit form đăng ký. Sau khi submit thành công, page sẽ redirect
   * sang dashboard của role tương ứng (`/client/dashboard` hoặc
   * `/therapist/dashboard`).
   *
   * @param {object} data
   * @param {string} data.fullName
   * @param {string} data.email
   * @param {string} data.password  Phải thỏa: 8+ ký tự, có hoa, thường, số.
   * @param {'client'|'therapist'} data.role
   * @param {string} [data.specialty]  Bắt buộc khi role = 'therapist'.
   */
  async register(data) {
    if (data.role === 'therapist' && !data.specialty) {
      throw new Error('Specialty bắt buộc khi role = therapist')
    }

    await this.fullNameInput.fill(data.fullName)
    await this.emailInput.fill(data.email)

    // Chọn role qua combobox (Radix UI Select).
    await this.roleCombobox.click()
    const roleOption =
      data.role === 'client'
        ? this.page.getByRole('option', { name: /Thân chủ/i })
        : this.page.getByRole('option', { name: /Tham vấn viên/i })
    await roleOption.click()

    if (data.role === 'therapist') {
      // Field specialty chỉ render khi role = therapist, phải click submit button
      // ở 1 promise riêng để chờ redirect.
      await this.specialtyInput.fill(data.specialty)
    }

    await this.passwordInput.fill(data.password)
    await this.confirmPasswordInput.fill(data.password)

    // Click submit + đợi redirect sang dashboard.
    await Promise.all([
      this.page.waitForURL(/\/(client|therapist)\/dashboard/, { timeout: 20_000 }),
      this.submitButton.click(),
    ])
  }
}
