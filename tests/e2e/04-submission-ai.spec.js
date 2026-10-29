/**
 * @file Test AI thought coach trên SubmissionInbox (TherapistNotesPage).
 *
 * Flow: chọn submission có `automaticThought` → click "AI draft nhận xét" →
 * LLM (`/ai/thought-records/coach`) trả về balanced thought + distortions.
 */
import { test, expect } from '@playwright/test'
import { loginAs, expectAiSuccess } from './_helpers.js'

test.describe.serial('SubmissionInbox — AI Thought Coach', () => {
  test('AI draft nhận xét cho thought record từ kimi-k3', async ({ page }) => {
    await loginAs(page, 'therapist')
    await page.goto('/therapist/notes')

    // Tab "Bài nộp" mặc định active. Danh sách lấy từ API: cần có ít nhất 1 bài
    // đã nộp (answer có automaticThought) của bệnh nhân được gán cho therapist
    // → AI có input để draft.
    const card = page.locator('button[aria-current]').first()
    await expect(card).toBeVisible({ timeout: 10_000 })
    await card.click()

    const thoughtCoachPromise = expectAiSuccess(page, '/ai/thought-records/coach')

    // Button "AI draft nhận xét"
    await page.getByRole('button', { name: /AI draft nhận xét|AI đang soạn/i }).click()

    const result = await thoughtCoachPromise

    // ─── Validate response shape ─────────────────────────────────
    expect(typeof result.balancedThought).toBe('string')
    expect(result.balancedThought.length).toBeGreaterThan(10)
    expect(Array.isArray(result.socraticQuestions)).toBe(true)
    expect(result.socraticQuestions.length).toBeGreaterThan(0)
    expect(Array.isArray(result.distortions)).toBe(true)
    expect(result.distortions.length).toBeGreaterThan(0)
    for (const d of result.distortions) {
      expect(typeof d.type).toBe('string')
      expect(typeof d.confidence).toBe('number')
      expect(d.confidence).toBeGreaterThanOrEqual(0)
      expect(d.confidence).toBeLessThanOrEqual(1)
    }

    // ─── Validate UI updated ─────────────────────────────────────
    // Feedback textarea phải chứa balancedThought.
    const feedbackArea = page.locator('textarea[id^="feedback-"]')
    await expect(feedbackArea).toContainText(result.balancedThought.substring(0, 30), {
      timeout: 10_000,
    })
  })
})
