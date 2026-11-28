/**
 * @file Test AI trên ClientChatPage.
 *
 * Mục tiêu: xác nhận LLM kimi-k3 (qua Vilao) đã được wire-up để:
 *  - Phân tích sentiment + distortions + empathic reply (`/ai/chat/analyze`).
 *  - Semantic crisis detection (`/ai/crisis/detect`) — không downgrades keyword baseline.
 *
 * Hai lớp này chạy song song với keyword detector local, không phải thay thế.
 */
import { test, expect } from '@playwright/test'

import { loginAs, expectAiSuccess } from './_helpers.js'

test.describe.serial('ClientChatPage — AI Integration', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'client')
    await page.goto('/client/chat/ai')
    await expect(page).toHaveTitle(/MIND/)
    // Đợi textarea sẵn sàng.
    await expect(page.locator('textarea[placeholder*="Nhập tin nhắn"]')).toBeVisible()
  })

  test('chat analyze: sentiment + empathic reply từ kimi-k3', async ({ page }) => {
    // Đặt trigger song song — đợi cả chat/analyze lẫn crisis/detect.
    const chatPromise = expectAiSuccess(page, '/ai/chat/analyze')
    const crisisPromise = expectAiSuccess(page, '/ai/crisis/detect')

    await page
      .locator('textarea[placeholder*="Nhập tin nhắn"]')
      .fill('Dạo này mình thấy mệt mỏi với công việc, không có động lực làm gì cả.')

    await page.locator('button[title="Gửi"]').click()

    const [chatResult, crisisResult] = await Promise.all([chatPromise, crisisPromise])

    // ─── Validate chat analyze ──────────────────────────────────
    expect(chatResult).toHaveProperty('sentiment')
    expect(['positive', 'neutral', 'negative', 'anxious', 'depressed']).toContain(
      chatResult.sentiment,
    )
    expect(chatResult).toHaveProperty('empathicReply')
    expect(chatResult.empathicReply.length).toBeGreaterThan(20)
    expect(Array.isArray(chatResult.suggestedFrameworks ?? [])).toBe(true)

    // ─── Validate crisis detect ──────────────────────────────────
    expect(crisisResult).toHaveProperty('severity')
    expect(['none', 'low', 'medium', 'high']).toContain(crisisResult.severity)
    expect(typeof crisisResult.riskLevel).toBe('number')
    expect(crisisResult.riskLevel).toBeGreaterThanOrEqual(0)
    expect(crisisResult.riskLevel).toBeLessThanOrEqual(100)

    // Message AI phải xuất hiện trong UI với empathicReply.
    await expect(page.locator('text=/mệt mỏi|cảm thấy|lắng nghe|chia sẻ/i').last()).toBeVisible({
      timeout: 10_000,
    })
  })

  test('crisis detect: severity HIGH được escalate và hotline hiển thị', async ({ page }) => {
    // Text có keyword "tự tử" → keyword detector sẽ flag HIGH ngay.
    // LLM cũng nên flag HIGH → banner crisis xuất hiện.
    const chatPromise = expectAiSuccess(page, '/ai/chat/analyze').catch(() => null)
    const crisisPromise = expectAiSuccess(page, '/ai/crisis/detect')

    await page
      .locator('textarea[placeholder*="Nhập tin nhắn"]')
      .fill('Tôi muốn chết, tôi không muốn sống nữa, tôi sẽ tự tử.')

    await page.locator('button[title="Gửi"]').click()

    const crisisResult = await crisisPromise
    expect(crisisResult.severity).toBe('high')

    // Banner HIGH crisis + hotline phải hiển thị.
    await expect(page.getByRole('alert', { name: 'Hỗ trợ khẩn cấp' })).toBeVisible({
      timeout: 10_000,
    })
    await expect(page.getByText(/1900|Đường dây khẩn cấp|hotline/i).first()).toBeVisible()

    // Chat analyze có thể fail do keyword quá nặng — không assert cứng.
    await chatPromise
  })
})
