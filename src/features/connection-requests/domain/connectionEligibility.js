export function connectionEligibility(
  requests = [],
  counselorId,
  assignedCounselorId,
  now = Date.now(),
) {
  const history = requests.filter((r) => r.counselorId === counselorId)
  const active = history.find((r) => ['approved', 'accepted'].includes(r.status))
  if (assignedCounselorId === counselorId || active)
    return {
      allowed: false,
      status: 'connected',
      label: 'Đã kết nối',
      message: 'Bạn đã được kết nối với tham vấn viên này. Không cần gửi yêu cầu lại.',
    }
  if (history.some((r) => r.status === 'awaiting_client'))
    return {
      allowed: false,
      status: 'suggested',
      label: 'Giám sát viên đề xuất',
      message:
        'Có đề xuất đang chờ bạn xác nhận. Xem lý do đề xuất rồi đồng ý hoặc từ chối trong Yêu cầu của tôi.',
    }
  if (history.some((r) => r.status === 'pending'))
    return {
      allowed: false,
      status: 'pending',
      label: 'Đang chờ giám sát viên',
      message: 'Yêu cầu đã được gửi. Bạn không cần gửi lại trong lúc chờ xem xét.',
    }
  const declined = history.filter((r) => r.status === 'declined' && r.origin !== 'supervisor')
  if (declined.length >= 3)
    return {
      allowed: false,
      status: 'limited',
      label: 'Đã hết lượt gửi lại',
      message:
        'Bạn đã dùng hết 2 lần gửi lại sau từ chối. Hãy trao đổi với giám sát viên hoặc chọn chuyên gia khác.',
    }
  const last = Math.max(
    0,
    ...declined.map((r) => Date.parse(r.respondedAt || r.reviewedAt || r.createdAt)),
  )
  const retryAt = last + 86400000
  if (last && now < retryAt)
    return {
      allowed: false,
      status: 'cooldown',
      label: 'Chưa đến thời gian gửi lại',
      message: `Có thể gửi lại từ ${new Date(retryAt).toLocaleString('vi-VN')}. Hãy xem lý do từ chối trước khi gửi lại.`,
      retryAt,
    }
  return {
    allowed: true,
    status: 'available',
    label: declined.length ? 'Gửi lại yêu cầu' : 'Yêu cầu kết nối',
    message: declined.length
      ? `Còn ${3 - declined.length}/2 lần gửi lại với tham vấn viên này. Yêu cầu vẫn cần giám sát viên xem xét.`
      : 'Yêu cầu của bạn sẽ được giám sát viên xem xét trước khi kết nối.',
  }
}
