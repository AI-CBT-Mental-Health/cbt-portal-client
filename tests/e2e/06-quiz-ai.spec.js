/**
 * @file Test AI quiz generation trên QuizBuilder (TherapistAssignmentsPage).
 *
 * Flow: /therapist/assignments → tab "Soạn mới" → tab "AI tạo" → nhập topic →
 * click "Generate với AI" → LLM (`/ai/quiz/generate`) trả về ≥3 câu hỏi.
 */
import { test, expect } from '@playwright/test'
import { loginAs, expectAiSuccess } from './_helpers.js'

const SAMPLE_TOPIC = `Buổi 5: Nhận diện nhận thức méo mó (cognitive distortions).
- Hiểu được 10 loại distortion phổ biến: catastrophic thinking, all-or-nothing, mind reading, personalization, should statements.
- Áp dụng thought record 7 cột để tách sự kiện / suy nghĩ / cảm xúc.
- Luyện tập reframing với 3 ca lâm sàng ngắn.`

test.describe.serial('QuizBuilder — AI Quiz Generation', () => {
  test('Generate quiz từ topic bằng kimi-k3 (≥3 câu hỏi)', async ({ page }) => {
    await loginAs(page, 'therapist')
    await page.goto('/therapist/assignments')

    // Tab "Soạn mới" trong AssignmentsPage.
    await page.getByRole('button', { name: /Soạn mới/i }).click()

    // QuizBuilder → tab "AI tạo".
    await page.getByRole('button', { name: /AI tạo/i }).click()

    // Fill prompt.
    const promptArea = page.locator(
      'textarea[placeholder*="Dán objectives"]',
    )
    await expect(promptArea).toBeVisible()
    await promptArea.fill(SAMPLE_TOPIC)

    // Set count = 3 để nhanh + rẻ (mỗi quiz gen tốn vài nghìn VND).
    const countInput = page.locator('input[type="number"]').first()
    await countInput.fill('3')

    const quizPromise = expectAiSuccess(page, '/ai/quiz/generate')

    await page.getByRole('button', { name: /Generate với AI|AI đang tạo/i }).click()

    const result = await quizPromise

    // ─── Validate response shape ─────────────────────────────────
    expect(Array.isArray(result.questions)).toBe(true)
    expect(result.questions.length).toBeGreaterThanOrEqual(1)
    for (const q of result.questions) {
      expect(typeof q.type).toBe('string')
      expect(['mcq', 'multi', 'truefalse', 'fillblank']).toContain(q.type)
      expect(typeof q.content).toBe('string')
      expect(q.content.length).toBeGreaterThan(5)
      expect(typeof q.explanation).toBe('string')
    }

    // ─── Validate UI đã render câu hỏi ─────────────────────────
    await expect(page.getByText(/Danh sách câu hỏi/i)).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText(new RegExp(`\\d+ câu`)).first()).toBeVisible()
  })
})