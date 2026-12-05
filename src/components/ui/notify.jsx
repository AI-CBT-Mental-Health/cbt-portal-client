import Swal from 'sweetalert2'

const Toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  showCloseButton: true,
  closeButtonAriaLabel: 'Đóng thông báo',
  timer: 4000,
  timerProgressBar: true,
  didOpen: (popup) => {
    popup.style.pointerEvents = 'auto'
    popup.onmouseenter = Swal.stopTimer
    popup.onmouseleave = Swal.resumeTimer
  },
})

function show(icon, message, options = {}) {
  return Toast.fire({
    icon,
    titleText: message,
    text: options.description,
    timer: options.timer ?? options.duration ?? 4000,
  })
}

export const notify = {
  success: (message, options) => show('success', message, options),
  error: (message, options) => show('error', message, options),
  info: (message, options) => show('info', message, options),
  warning: (message, options) => show('warning', message, options),
  async promise(operation, messages) {
    show('info', messages.loading, { timer: 0 })
    const loadingPopup = Swal.getPopup()
    const resolveMessage = (message, value) =>
      typeof message === 'function' ? message(value) : message
    try {
      const result = await operation
      if (Swal.getPopup() === loadingPopup) {
        show('success', resolveMessage(messages.success, result))
      }
      return result
    } catch (error) {
      if (Swal.getPopup() === loadingPopup) {
        show('error', resolveMessage(messages.error, error))
      }
      throw error
    }
  },
  dismiss: () => Swal.close(),
}
