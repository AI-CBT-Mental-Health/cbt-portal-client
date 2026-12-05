/**
 * @file ClientIntakePage — POM cho `/client/intake` (wizard 4 bước theo 5P).
 *
 * Source tham chiếu: `src/pages/ClientIntakePage.jsx`.
 *
 * Steps:
 *   1. Đồng ý (consent) — checkbox + breath anchor circle.
 *   2. Câu chuyện (textarea #intake-description) + câu hỏi an toàn
 *      (`[data-testid="safety-options"]`) + nhóm tuổi
 *      (`[data-testid="age-options"]`) + 3 lifestyle groups.
 *   3. Mục tiêu chính (textarea #broad-goal) + 8 candidate operational goals.
 *   4. Suitability: motivation + time + social support (3 nhóm button).
 *
 * Sau bước 4, server trả về bản nháp 5P. Người dùng phải bấm nút
 * "Xem tham vấn viên được đề xuất" để tới `/client/counselors`.
 *
 * Selector strategy:
 *   - Mỗi option là `<button>` chứa label + desc (accessible name = label + desc
 *     nối liền, KHÔNG có khoảng trắng giữa) → dùng regex neo đầu.
 *   - Nhóm tuổi / an toàn dùng `data-testid` để không phụ thuộc thứ tự.
 */

import { stepShot } from '../helpers/screenshot.js'

import { BasePage } from './base.page.js'

export class ClientIntakePage extends BasePage {
  // ─── Step 1: consent ────────────────────────────────────────────
  get consentCheckbox() {
    return this.page.getByRole('checkbox', { name: /đồng ý/i })
  }
  get beginCircle() {
    // Source: <button aria-label="Bắt đầu — khi bạn sẵn sàng"> (BreathAnchor).
    return this.page.getByRole('button', { name: /Bắt đầu — khi bạn sẵn sàng/i })
  }
  get continueButton() {
    // Text thật trong DOM: "Tiếp tục" hoặc "Hoàn thành phần này" (khi chưa đủ).
    return this.page.getByRole('button', { name: /^(Tiếp tục|Hoàn thành phần này)$/ })
  }
  get finishButton() {
    return this.page.getByRole('button', { name: /^Hoàn thành đánh giá$/ })
  }
  /** Nút hiện sau khi bản nháp 5P đã hiển thị. */
  get gotoCounselorsButton() {
    return this.page.getByRole('button', { name: /Xem tham vấn viên được đề xuất/i })
  }
  get safetyOptions() {
    return this.page.getByTestId('safety-options')
  }
  get ageOptions() {
    return this.page.getByTestId('age-options')
  }

  async goto() {
    await this.page.goto('/client/intake')
    // Step 1 (consent) chưa có nút "Tiếp tục" — chỉ có breath anchor.
    // Đợi signature element của step 1: checkbox consent.
    await this.expectLoaded(/\/client\/intake/, this.consentCheckbox)
  }

  async acceptConsent() {
    // Checkbox có class `sr-only` (visually hidden) + span overlay.
    // Click label chứa checkbox thay vì input để tránh span intercept.
    await this.page.getByText('Tôi đã đọc và').click()
  }

  async clickBegin() {
    await this.beginCircle.click()
    await this.page.waitForTimeout(500) // animation
  }

  // ─── Step 2: câu chuyện + an toàn + tuổi + lifestyle ────────────

  async fillIntakeText(text) {
    const ta = this.page.locator('#intake-description')
    await ta.fill(text)
  }

  /**
   * Trả lời câu hỏi nguy hiểm tức thì.
   * @param {'no'|'yes'|'unsure'} answer
   */
  async pickSafetyAnswer(answer) {
    const pattern = {
      no: /^KhôngMình không nghĩ/,
      yes: /^CóMình đang nghĩ/,
      unsure: /^Không chắcMình không chắc/,
    }[answer]
    if (!pattern) throw new Error(`safetyAnswer không hợp lệ: ${answer}`)
    await this.safetyOptions.getByRole('button', { name: pattern }).click()
  }

  /**
   * Chọn nhóm tuổi.
   * @param {'adolescent'|'adult'|'older'} ageGroup
   */
  async pickAgeGroup(ageGroup) {
    const pattern = {
      adolescent: /^Vị thành niên/,
      adult: /^Người lớn/,
      older: /^Cao tuổi/,
    }[ageGroup]
    if (!pattern) throw new Error(`ageGroup không hợp lệ: ${ageGroup}`)
    await this.ageOptions.getByRole('button', { name: pattern }).click()
  }

  async pickLifestyle({ sleep, exercise, socialSupport }) {
    // Button accessible name = label + desc (vd: "Trung bình5-7 giờ, hoặc không đều").
    const sleepLabel = { good: 'Tốt', fair: 'Trung bình', poor: 'Kém' }[sleep]
    const exerciseLabel = {
      regular: 'Thường xuyên',
      occasional: 'Thỉnh thoảng',
      sedentary: 'Ít vận động',
    }[exercise]
    const socialLabel = {
      strong: 'Mạnh',
      moderate: 'Trung bình',
      weak: 'Yếu, hoặc rất ít',
    }[socialSupport]

    // Đợi step 2 render xong.
    await this.page.getByText('Giấc ngủ').waitFor({ state: 'visible', timeout: 15_000 })

    // Helper: tìm group theo heading h3, click button trong đó.
    async function clickInGroup(headingText, buttonLabel) {
      // Tìm heading h3 có text = headingText, sau đó đi lên DOM ancestor gần nhất
      // là div cha của nó, tìm button trong div đó.
      const heading = this.page.locator(`h3:text-is("${headingText}")`).first()
      await heading.waitFor({ state: 'visible', timeout: 10_000 })
      // Group container là ancestor div gần nhất chứa cả heading + buttons.
      // Dùng :has() với heading làm anchor.
      const group = this.page
        .locator('div')
        .filter({ has: this.page.locator(`h3:text-is("${headingText}")`) })
        .first()
      await group
        .getByRole('button', { name: new RegExp(buttonLabel) })
        .first()
        .click()
    }

    await clickInGroup.call(this, 'Giấc ngủ', sleepLabel)
    await clickInGroup.call(this, 'Vận động thể chất', exerciseLabel)
    await clickInGroup.call(this, 'Hỗ trợ xã hội', socialLabel)
  }

  // ─── Step 3: broad goal + operational goals ─────────────────────

  async fillBroadGoal(goal) {
    await this.page.locator('#broad-goal').fill(goal)
  }

  /**
   * Click N candidate goal đầu tiên (trong 8 candidates cố định).
   * @param {number} count  Số goal cần chọn.
   */
  async pickOperationalGoals(count = 2) {
    // Source: 8 button trong <ul className="border-y border-slate-200">.
    // Mỗi button có span với label. Click button thứ `i`.
    for (let i = 0; i < count; i++) {
      // Mỗi button có cùng cấu trúc → chọn theo vị trí trong <ul>.
      // An toàn nhất: button có class "flex w-full items-baseline gap-4 py-4".
      await this.page.getByTestId('goal-options').getByRole('button').nth(i).click()
    }
  }

  // ─── Step 4: suitability ───────────────────────────────────────

  /**
   * Helper: tìm EditorialQuestion theo heading h3, click button trong đó.
   * @param {string} questionText  Câu hỏi (heading h3).
   * @param {string} optionLabel   Label của option (regex match).
   */
  async _clickInQuestion(questionText, optionLabel) {
    const heading = this.page.locator(`h3:text-is("${questionText}")`).first()
    await heading.waitFor({ state: 'visible', timeout: 10_000 })
    const group = this.page
      .locator('div')
      .filter({
        has: this.page.locator(`h3:text-is("${questionText}")`),
      })
      .first()
    await group
      .getByRole('button', { name: new RegExp(optionLabel) })
      .first()
      .click()
  }

  async pickMotivation(level) {
    // 4 options: 'Đang phân vân' | 'Có chút' | 'Khá quyết tâm' | 'Rất cao'.
    await this._clickInQuestion('Bạn có thực sự muốn thay đổi tình trạng hiện tại?', level)
  }

  async pickTimeCommitment(option) {
    // 3 options: 'Hằng tuần' | 'Hai tuần một lần' | 'Linh hoạt'.
    await this._clickInQuestion('Bạn có thể dành bao nhiêu thời gian mỗi tuần?', option)
  }

  async pickSocialSupport(level) {
    // 4 options: 'Một mình' | 'Vài người' | 'Gia đình, hoặc bạn thân' | 'Vững vàng'.
    await this._clickInQuestion('Gia đình hoặc bạn bè có hỗ trợ bạn lúc này không?', level)
  }

  // ─── Navigation ────────────────────────────────────────────────

  async next({ flowName = '02-client-intake', step = '' } = {}) {
    // Scroll button vào view trước (step 2 rất dài → button ở cuối).
    await this.continueButton.scrollIntoViewIfNeeded()
    await this.continueButton.click()
    await this.page.waitForTimeout(500)
    if (step) await stepShot(this.page, flowName, `step-${step}-loaded`)
  }

  /**
   * Nộp đánh giá → server trả bản nháp 5P → bấm nút tới `/client/counselors`.
   *
   * Không tự nhảy trang: sau khi submit, UI hiện bản nháp 5P và người dùng
   * phải bấm nút mới tới trang tham vấn viên.
   */
  async finish({ flowName = '02-client-intake' } = {}) {
    await stepShot(this.page, flowName, '05-step4-ready')
    await this.finishButton.click()

    // Đợi bản nháp 5P xuất hiện rồi mới bấm nút đi tiếp.
    await this.gotoCounselorsButton.waitFor({ state: 'visible', timeout: 60_000 })
    await stepShot(this.page, flowName, '06-formulation-draft')

    await Promise.all([
      this.page.waitForURL(/\/client\/counselors/, { timeout: 30_000 }),
      this.gotoCounselorsButton.click(),
    ])
    await stepShot(this.page, flowName, '07-finish-redirect-counselors')
  }
}
