export const notificationLabels = {
  curriculum_invited: 'Lời mời tham gia chương trình điều trị',
  session_invited: 'Tham vấn viên mời bạn vào buổi trị liệu',
  exercise_submitted: 'Thân chủ vừa nộp hoặc cập nhật bài tập',
  exercise_assigned: 'Bạn có bài tập mới từ tham vấn viên',
  exercise_updated: 'Bài tập của bạn vừa được cập nhật',
  exercise_deleted: 'Bài tập của bạn đã bị xoá',
  exercise_cancelled: 'Bài tập của bạn đã bị hủy',
  exercise_due_soon: 'Bài tập chưa nộp sắp đến hạn',
  exercise_revision_requested: 'Tham vấn viên yêu cầu nộp lại bài tập',
  curriculum_updated: 'Chương trình và học liệu vừa được cập nhật',
  session_confirmed: 'Lịch hẹn đã được xác nhận',
  session_proposed: 'Bạn có đề xuất lịch hẹn mới',
  session_cancelled: 'Lịch hẹn đã được hủy',
  therapy_session_reminder: 'Nhắc buổi tham vấn sắp tới',
  session_reminder_1h: 'Buổi tham vấn sẽ bắt đầu sau khoảng 1 giờ',
  session_reminder_15m: 'Buổi tham vấn sẽ bắt đầu sau khoảng 15 phút',
  connection_request_new: 'Có yêu cầu kết nối mới',
  connection_accepted: 'Yêu cầu kết nối đã được chấp thuận',
  connection_declined: 'Yêu cầu kết nối chưa được chấp thuận',
  chat_message_new: 'Bạn có tin nhắn mới',
  crisis_alert: 'Có thông báo cần được hỗ trợ',
  enrollment_cancelled: 'Chương trình đã được hủy',
  crypto_setup_required: 'Hoàn tất thiết lập tin nhắn riêng tư',
}
export const notificationChannels = {
  email: 'Qua email',
  in_app: 'Trong ứng dụng',
  web_push: 'Qua trình duyệt',
  sms: 'Qua SMS',
}
export function notificationTitle(event) {
  return notificationLabels[event] || 'Cập nhật từ MIND'
}
