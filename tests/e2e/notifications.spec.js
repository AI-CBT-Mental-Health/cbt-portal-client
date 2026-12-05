import { test, expect } from '@playwright/test'

test('SweetAlert2 renders safe toast text and supports manual dismissal', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.evaluate(async () => {
    const { notify } = await import('/src/components/ui/notify.jsx')
    notify.success('<b>Đã lưu hồ sơ</b>', { timer: 0, description: 'Thông báo SweetAlert2' })
  })
  const toast = page.locator('.swal2-toast')
  await expect(toast).toBeVisible()
  await expect(toast.locator('.swal2-title')).toHaveText('<b>Đã lưu hồ sơ</b>')
  await expect(toast.locator('.swal2-title b')).toHaveCount(0)
  await expect(toast).toContainText('Thông báo SweetAlert2')
  await toast.getByRole('button', { name: 'Đóng thông báo' }).click()
  await expect(toast).toHaveCount(0)
})

test('page controls below the toast remain clickable', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.evaluate(async () => {
    const button = document.createElement('button')
    button.id = 'toast-underlay-probe'
    button.textContent = 'Kiểm tra nút bên dưới'
    button.style.cssText = 'position:fixed;right:30px;bottom:30px;z-index:1000'
    button.onclick = () => {
      button.textContent = 'Đã nhấn'
    }
    document.body.appendChild(button)
    const { notify } = await import('/src/components/ui/notify.jsx')
    notify.info('Thông báo không chặn trang', { timer: 0 })
  })
  await expect(page.locator('.swal2-toast')).toBeVisible()
  await page.locator('#toast-underlay-probe').click()
  await expect(page.locator('#toast-underlay-probe')).toHaveText('Đã nhấn')
  await page.locator('.swal2-toast').getByRole('button', { name: 'Đóng thông báo' }).click()
  await expect(page.locator('.swal2-toast')).toHaveCount(0)
})

test('a failed login displays the API error through SweetAlert2', async ({ page }) => {
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/auth/login')) {
      await route.fulfill({ status: 400, json: { message: 'Thông tin đăng nhập không đúng' } })
    } else if (path.endsWith('/auth/csrf')) {
      await route.fulfill({ json: { csrfToken: 'test-csrf' } })
    } else {
      await route.fulfill({ json: {} })
    }
  })
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('test@example.com')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('invalid-password')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page.locator('.swal2-toast')).toContainText('Thông tin đăng nhập không đúng')
  await expect(page.locator('.swal2-icon-error')).toBeVisible()
})

test('SweetAlert2 toast can be dismissed while a modal is open', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.evaluate(async () => {
    const { default: React } = await import('/node_modules/.vite/deps/react.js')
    const { default: ReactDOM } = await import('/node_modules/.vite/deps/react-dom_client.js')
    const { createRoot } = ReactDOM
    const { Dialog, DialogContent, DialogTitle, DialogDescription } =
      await import('/src/components/ui/dialog.jsx')
    const host = document.createElement('div')
    document.body.appendChild(host)
    createRoot(host).render(
      React.createElement(
        Dialog,
        { open: true },
        React.createElement(
          DialogContent,
          null,
          React.createElement(DialogTitle, null, 'Biểu mẫu đang mở'),
          React.createElement(DialogDescription, null, 'Kiểm tra thông báo trên biểu mẫu'),
          React.createElement('input', { 'aria-label': 'Nội dung biểu mẫu' }),
        ),
      ),
    )
  })
  await expect(page.getByRole('dialog', { name: 'Biểu mẫu đang mở' })).toBeVisible()
  await page.evaluate(async () => {
    const { notify } = await import('/src/components/ui/notify.jsx')
    notify.error('Không lưu được biểu mẫu', { timer: 0 })
  })
  await page.locator('.swal2-toast').getByRole('button', { name: 'Đóng thông báo' }).click()
  await expect(page.locator('.swal2-toast')).toHaveCount(0)
  await expect(page.getByRole('dialog', { name: 'Biểu mẫu đang mở' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Nội dung biểu mẫu' }).fill('Tiếp tục chỉnh sửa')
})
