import { waitFor } from '@testing-library/react'
import Swal from 'sweetalert2'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { notify } from './notify'

afterEach(() => {
  Swal.close()
  vi.restoreAllMocks()
})

describe('SweetAlert2 notifications', () => {
  it.each(['success', 'error', 'info', 'warning'])('renders %s using SweetAlert2', async (icon) => {
    notify[icon]('Đã xử lý', { timer: 0 })
    await waitFor(() => expect(Swal.getTitle()?.innerText).toBe('Đã xử lý'))
    expect(Swal.getPopup()).toHaveClass('swal2-toast')
    expect(Swal.getIcon()).toHaveClass(`swal2-${icon}`)
    expect(Swal.getConfirmButton()).not.toBeVisible()
  })

  it('renders external messages as text instead of HTML', async () => {
    const message = '<img src=x onerror=alert(1)>'
    notify.error(message, { timer: 0, description: '<b>Chi tiết</b>' })
    await waitFor(() => expect(Swal.getTitle()?.innerText).toBe(message))
    expect(Swal.getTitle().querySelector('img')).toBeNull()
    expect(Swal.getHtmlContainer().textContent).toBe('<b>Chi tiết</b>')
    expect(Swal.getHtmlContainer().querySelector('b')).toBeNull()
  })

  it('pauses the dismissal timer while the user reads a toast', async () => {
    const stop = vi.spyOn(Swal, 'stopTimer')
    const resume = vi.spyOn(Swal, 'resumeTimer')
    notify.info('Thông tin')
    await waitFor(() => expect(Swal.getPopup()?.onmouseenter).toBeTypeOf('function'))
    Swal.getPopup().dispatchEvent(new MouseEvent('mouseenter'))
    Swal.getPopup().dispatchEvent(new MouseEvent('mouseleave'))
    expect(stop).toHaveBeenCalledOnce()
    expect(resume).toHaveBeenCalledOnce()
  })

  it('dismisses the current notification', async () => {
    notify.success('Đã lưu', { timer: 0 })
    await waitFor(() => expect(Swal.getPopup()).toBeInTheDocument())
    notify.dismiss()
    await waitFor(() => expect(Swal.getPopup()).toBeNull())
  })

  it('returns the original result after replacing loading with success', async () => {
    let resolve
    const operation = new Promise((done) => { resolve = done })
    const result = notify.promise(operation, {
      loading: 'Đang lưu',
      success: (value) => `Đã lưu ${value.id}`,
      error: 'Không lưu được',
    })
    await waitFor(() => expect(Swal.getTitle()?.innerText).toBe('Đang lưu'))
    resolve({ id: 42 })
    await expect(result).resolves.toEqual({ id: 42 })
    await waitFor(() => expect(Swal.getTitle()?.innerText).toBe('Đã lưu 42'))
    expect(Swal.getIcon()).toHaveClass('swal2-success')
  })

  it('does not replace a newer notification when an operation finishes', async () => {
    let resolve
    const operation = new Promise((done) => { resolve = done })
    const result = notify.promise(operation, { loading: 'Đang lưu', success: 'Đã lưu', error: 'Lỗi' })
    notify.warning('Thông báo mới', { timer: 0 })
    resolve('done')
    await expect(result).resolves.toBe('done')
    expect(Swal.getTitle().innerText).toBe('Thông báo mới')
  })

  it('does not replace a newer notification when an operation fails', async () => {
    let reject
    const operation = new Promise((_resolve, fail) => { reject = fail })
    const result = notify.promise(operation, { loading: 'Đang lưu', success: 'Đã lưu', error: 'Lỗi' })
    notify.warning('Thông báo mới', { timer: 0 })
    reject(new Error('Thất bại'))
    await expect(result).rejects.toThrow('Thất bại')
    expect(Swal.getTitle().innerText).toBe('Thông báo mới')
  })

  it('shows failure and preserves the rejected operation', async () => {
    const error = new Error('Kết nối bị ngắt')
    await expect(notify.promise(Promise.reject(error), {
      loading: 'Đang lưu', success: 'Đã lưu', error: (reason) => reason.message,
    })).rejects.toBe(error)
    await waitFor(() => expect(Swal.getTitle()?.innerText).toBe(error.message))
    expect(Swal.getIcon()).toHaveClass('swal2-error')
  })
})
