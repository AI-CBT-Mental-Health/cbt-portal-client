export function notificationTarget(item, root) {
  let context = {}
  try {
    context = typeof item.context === 'string' ? JSON.parse(item.context) : item.context || {}
  } catch {
    /* Legacy notifications have no target. */
  }
  const data = context.data || {}
  const id = (value) => encodeURIComponent(String(value))
  let target = context.actionUrl
  if (typeof target !== 'string' || !target.startsWith(`${root}/`) || target.includes('\\'))
    target = null
  if (item.eventType.startsWith('session') && data.sessionId) {
    if (root === '/therapist')
      target = `${root}/schedule?sessionId=${id(data.sessionId)}${data.scheduledAt ? `&date=${id(String(data.scheduledAt).slice(0, 10))}` : ''}`
    else if (!target || target === `${root}/sessions`)
      target = `${root}/sessions?sessionId=${id(data.sessionId)}`
  }
  if (item.eventType.startsWith('chat') && data.threadId)
    target = `${root}/chat/${id(data.threadId)}`
  if (item.eventType.startsWith('exercise') && root === '/client') {
    // Bài tập đã bị hủy → không mở tới bài đã xoá, dẫn về danh sách bài tập.
    if (item.eventType === 'exercise_cancelled') target = `${root}/exercises`
    // Bài còn hiệu lực → mở thẳng trang làm bài riêng, không qua lịch bài tập.
    else if (data.exerciseId) target = `${root}/assignments/${id(data.exerciseId)}/work`
    else if (!target || target === `${root}/sessions`) target = `${root}/exercises`
  }
  if (!target)
    target = `${root}/${item.eventType.startsWith('connection') ? (root === '/therapist' ? 'inbox' : 'my-requests') : /^(chat|crypto)/.test(item.eventType) ? 'chat' : root === '/therapist' ? 'schedule' : 'sessions'}`
  const url = new URL(target, 'https://local.invalid')
  if (
    item.eventType.startsWith('session') &&
    !data.sessionId &&
    root === '/client' &&
    url.pathname === '/client/sessions'
  ) {
    url.searchParams.set('appointments', 'all')
    url.searchParams.set('notification', 'legacy')
    url.hash = 'appointment-history'
  }
  if (data.sessionId) url.searchParams.set('notificationTarget', String(data.sessionId))
  else if (data.requestId) url.searchParams.set('notificationTarget', String(data.requestId))
  else if (data.threadId) url.searchParams.set('notificationTarget', String(data.threadId))
  return `${url.pathname}${url.search}${url.hash}`
}
