/**
 * @file ClientIntakePage — POM cho `/client/intake` (5-step wizard có PHQ-9).
 *
 * Source tham chiếu: `src/pages/ClientIntakePage.jsx`.
 *
 * Steps:
 *   1. Đồng ý tham gia (consent) — checkbox + breath anchor circle.
 *   2. PHQ-9 (9 câu, mỗi câu 4 button label: "Không có" / "Vài ngày" / "Hơn nửa số ngày" / "Gần như mỗi ngày").
 *   3. Intake text (textarea) + 3 lifestyle groups (giấc ngủ / vận động / hỗ trợ xã hội).
 *   4. Broad goal (textarea) + 8 candidate operational goals (button list).
 *   5. Suitability: motivation + time + social support (3 nhóm button).
 *
 * Hard-block: nếu Q9 ≥ 1 hoặc score ≥ 15 → redirect sang `/client/crisis-support`.
 * Test full-flow PHẢI tránh điều này (Q9 = 0, tổng ≤ 14).
 *
 * Selector strategy:
 *   - Mỗi option trong PHQ-9 là `<button>` chứa text label (KHÔNG phải radio).
 *   - Trong 1 câu có 4 button liên tiếp → dùng `.nth(idx)` theo index.
 *   - Lifestyle options cũng là button — dùng `getByRole('button', { name: <label> })`.
 *   - Goal candidate button có 1 checkbox-like span + label.
 */

import { BasePage } from './base.page.js'
import { stepShot } from '../helpers/screenshot.js'

export const PHQ9_OPTIONS = [
  { value: 0, label: 'Không có' },
  { value: 1, label: 'Vài ngày' },
  { value: 2, label: 'Hơn nửa số ngày' },
  { value: 3, label: 'Gần như mỗi ngày' },
]

/** Mặc định "vừa phải": tổng 8, Q9 = 0, severity = mild (an toàn). */
export const PHQ9_DEFAULT_SCORES = [1, 1, 1, 1, 1, 1, 1, 1, 0]

export class ClientIntakePage extends BasePage {
  // ─── Step 1: consent ────────────────────────────────────────────
  get consentCheckbox() {
    // Source: <input type="checkbox" className="sr-only" checked={data.consent} ... />
    // Wrap trong <label>. Click label để toggle.
    return this.page.getByRole('checkbox', { name: /đồng ý/i })
  }
  get beginCircle() {
    // Source: <button aria-label="Bắt đầu — khi bạn sẵn sàng"> (BreathAnchor).
    return this.page.getByRole('button', { name: /Bắt đầu — khi bạn sẵn sàng/i })
  }
  get continueButton() {
    // Text thật trong DOM: "Tiếp tục →" (có mũi tên) hoặc "Hoàn thành phần này".
    // Dùng `name: /Tiếp tục|Hoàn thành phần này/i` để match cả 2.
    return this.page.getByRole('button', { name: /Tiếp tục|Hoàn thành phần này/i })
  }
  get finishButton() {
    return this.page.getByRole('button', { name: /Hoàn thành & gặp tham vấn viên/i })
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
    await this.page.getByText('Tôi đã đọc và đồng ý với ba điều trên.').click()
  }

  async clickBegin() {
    await this.beginCircle.click()
    await this.page.waitForTimeout(500) // animation
  }

  // ─── Step 2: PHQ-9 ──────────────────────────────────────────────

  /**
   * Trả lời 9 câu PHQ-9. Mỗi câu có 4 button label; chọn theo index (0-3).
   *
   * Cách chọn: trong mỗi câu, button thứ `score` được click. Để tìm button
   * đúng, dùng `getByRole('button', { name: <label> }).nth(questionIndex)`.
   *
   * @param {number[]} scores  Mảng 9 số, mỗi số 0-3.
   */
  async answerPhq9(scores) {
    if (scores.length !== 9) {
      throw new Error(`PHQ-9 cần đúng 9 câu, nhận ${scores.length}`)
    }
    for (let i = 0; i < 9; i++) {
      const score = scores[i]
      const label = PHQ9_OPTIONS[score]?.label
      if (!label) throw new Error(`Score ${score} không hợp lệ (0-3).`)
      // Mỗi câu có 1 row <li> chứa 4 button. nth(i) → button thứ `i`
      // trong tổng số 4×9=36 button trên page.
      const btn = this.page.getByRole('button', { name: new RegExp(`^${label}$`) }).nth(i)
      await btn.click()
    }
  }

  // ─── Step 3: intake text + lifestyle ────────────────────────────

  async fillIntakeText(text) {
    const ta = this.page.locator('#intake-description')
    await ta.fill(text)
  }

  async pickLifestyle({ sleep, exercise, socialSupport }) {
    // Button accessible name = label + desc (vd: "Trung bình 5-7 giờ, hoặc không đều").
    // Dùng regex không anchor để match cả 2 phần.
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

    // Đợi step 3 render xong.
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

  // ─── Step 4: broad goal + operational goals ─────────────────────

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

  // ─── Step 5: suitability ───────────────────────────────────────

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
    // Scroll button vào view trước (PHQ-9 step rất dài → button ở cuối).
    await this.continueButton.scrollIntoViewIfNeeded()
    await this.continueButton.click()
    await this.page.waitForTimeout(500)
    if (step) await stepShot(this.page, flowName, `step-${step}-loaded`)
  }

  async finish({ flowName = '02-client-intake' } = {}) {
    await stepShot(this.page, flowName, '05-step5-ready')
    await Promise.all([
      this.page.waitForURL(/\/client\/counselors/, { timeout: 30_000 }),
      this.finishButton.click(),
    ])
    await stepShot(this.page, flowName, '06-finish-redirect-counselors')
  }
}
