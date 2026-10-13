/**
 * @file Test AI SOAP draft trên TherapistSessionRoomPage.
 *
 * Flow: vào tab Bridging → paste transcript (≥50 ký tự) → sang tab Notes →
 * click "AI soạn SOAP" → LLM (`/ai/soap-note/draft`) trả về SOAP đầy đủ 4 phần.
 */
import { test, expect } from '@playwright/test'
import { loginAs, expectAiSuccess } from './_helpers.js'

const SAMPLE_TRANSCRIPT = `Bệnh nhân chia sẻ rằng tuần qua cảm thấy lo lắng về deadline công việc. Bệnh nhân báo khó ngủ 3 đêm liên tiếp, tâm trạng bồn chồn. Bệnh nhân đã thử hít thở sâu nhưng vẫn căng thẳng. Bệnh nhân đặt mục tiêu thảo luận chiến lược quản lý thời gian và thực hành progressive muscle relaxation trong tuần tới.`

test.describe.serial('TherapistSessionRoomPage — AI SOAP Draft', () => {
  test('AI soạn SOAP note từ transcript (kimi-k3)', async ({ page }) => {
    await loginAs(page, 'therapist')
    await page.goto('/therapist/session-room')

    // Tab Bridging default. Paste vào textarea có placeholder đó.
    const transcriptArea = page.locator(
      'textarea[placeholder*="Paste transcript phiên trị liệu"]',
    )
    await expect(transcriptArea).toBeVisible()
    await transcriptArea.fill(SAMPLE_TRANSCRIPT)

    // Switch sang tab Notes.
    await page.getByRole('button', { name: /3\. Notes/i }).click()

    // Đặt promise trước khi click.
    const soapPromise = expectAiSuccess(page, '/ai/soap-note/draft')

    await page.getByRole('button', { name: /AI soạn SOAP|Đang soạn/i }).click()

    const soap = await soapPromise

    // ─── Validate SOAP shape ────────────────────────────────────
    expect(typeof soap.subjective).toBe('string')
    expect(soap.subjective.length).toBeGreaterThan(10)
    expect(typeof soap.objective).toBe('string')
    expect(soap.objective.length).toBeGreaterThan(10)
    expect(typeof soap.assessment).toBe('string')
    expect(soap.assessment.length).toBeGreaterThan(10)
    expect(typeof soap.plan).toBe('string')
    expect(soap.plan.length).toBeGreaterThan(10)
    expect(Array.isArray(soap.homeworkSuggestions ?? [])).toBe(true)

    // ─── Validate UI đã fill notes textarea ────────────────────
    // Notes textarea trong tab notes (rows=12, không có placeholder cụ thể).
    // Tìm textarea có chứa "S: ".
    await expect(page.locator('textarea').filter({ hasText: 'S: ' }).first()).toBeVisible({
      timeout: 10_000,
    })
  })

  test('Transcript < 50 ký tự → warning, không gọi LLM', async ({ page }) => {
    await loginAs(page, 'therapist')
    await page.goto('/therapist/session-room')

    const transcriptArea = page.locator(
      'textarea[placeholder*="Paste transcript phiên trị liệu"]',
    )
    await transcriptArea.fill('ngắn quá')

    await page.getByRole('button', { name: /3\. Notes/i }).click()

    // Click "AI soạn SOAP" — không đủ transcript → toast warning.
    const soapCall = page.waitForRequest(
      (req) => req.url().includes('/ai/soap-note/draft') && req.method() === 'POST',
      { timeout: 3_000 },
    ).catch(() => null)
    await page.getByRole('button', { name: /AI soạn SOAP/i }).click()
    const req = await soapCall
    expect(req, 'Không nên gọi LLM khi transcript < 50 ký tự').toBeNull()
  })
})