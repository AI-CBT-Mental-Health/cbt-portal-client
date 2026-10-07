import { test, expect } from '@playwright/test'
import { loginAs } from './_helpers.js'

test('debug chat page', async ({ page }) => {
  page.on('request', (req) => {
    if (req.url().includes('/ai/')) console.log('REQ:', req.method(), req.url())
  })
  page.on('response', (res) => {
    if (res.url().includes('/ai/')) console.log('RES:', res.status(), res.url())
  })
  page.on('console', (msg) => console.log('BROWSER:', msg.type(), msg.text()))
  await loginAs(page, 'client')
  await page.goto('/client/chat')
  await page.waitForLoadState('networkidle')
  await page.locator('textarea[placeholder*="Nhập tin nhắn"]').fill('Test text đơn giản')
  await page.locator('button[title="Gửi"]').click()
  await page.waitForTimeout(15000)
})