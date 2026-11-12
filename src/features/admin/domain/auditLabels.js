/**
 * @file auditLabels — nhãn tiếng Việt cho action/entity của audit log.
 *
 * ## Vì sao map ở FE chứ không để BE trả
 *
 * BE trả khoá thô (`action`, `entity`) là đúng — đó là dữ liệu nguyên bản và
 * là hợp đồng ổn định. Nhãn hiển thị là thuộc tính trình bày: thêm một action
 * mới ở BE không nên bắt buộc phải sửa BE + deploy lại BE trước FE.
 *
 * ## Nguồn khoá
 *
 * Liệt kê từ `rg "action: '...'"` / `rg "entity: '...'"` trong
 * `api-cbt-portal-client/src`. Khi BE thêm action/entity mới, thêm vào đây.
 *
 * ## Fallback
 *
 * Action chưa có nhãn → trả về CHÍNH khoá gốc (không phải chuỗi rỗng hay
 * "Hành động không xác định"). Lý do: người vận hành cần biết chính xác hành
 * vi gốc để tra cứu; nhãn chung chung làm mất thông tin. `isKnownAction` /
 * `isKnownEntity` cho biết khoá nào còn thiếu nhãn để hiển thị kiểu mono
 * (phân biệt "chưa dịch" với "đã dịch").
 */

/** Nhãn tiếng Việt cho `action` của audit log. */
const ACTION_LABELS = {
  // CRUD chung
  create: 'Tạo',
  update: 'Cập nhật',
  delete: 'Xoá',
  archive: 'Lưu trữ',
  clone: 'Nhân bản',
  reorder: 'Sắp xếp lại',
  upsert: 'Tạo hoặc cập nhật',

  // Người dùng & tài khoản
  update_user: 'Cập nhật người dùng',
  deletion_requested: 'Yêu cầu xoá tài khoản',
  deletion_confirmed: 'Xác nhận xoá tài khoản',
  deletion_cancelled: 'Huỷ xoá tài khoản',
  account_deletion_completed: 'Hoàn tất xoá tài khoản',

  // Mã hoá E2E
  crypto_setup: 'Thiết lập khoá mã hoá',
  crypto_key_rotated: 'Đổi khoá mã hoá',
  crypto_recovery: 'Khôi phục khoá mã hoá',
  crypto_recovery_failed: 'Khôi phục khoá mã hoá thất bại',
  crypto_admin_reset: 'Quản trị viên reset khoá mã hoá',
  crypto_challenge_issued: 'Cấp challenge kiểm chứng',

  // Trò chuyện
  chat_message_sent: 'Gửi tin nhắn trò chuyện',
  chat_thread_created: 'Tạo cuộc trò chuyện',
  chat_thread_observed: 'Theo dõi cuộc trò chuyện',
  chat_thread_archived: 'Lưu trữ cuộc trò chuyện',
  chat_escrow_read: 'Đọc tin nhắn ký gửi',
  chat_legacy_plaintext_wiped: 'Xoá tin nhắn plaintext cũ',
  escrow_disclosure_accepted: 'Chấp nhận công bố ký gửi',

  // Vận hành & giám sát
  purge: 'Dọn dữ liệu cũ',
  purge_audit_logs: 'Dọn audit log cũ',
  triage: 'Phân loại cảnh báo',
  suggest: 'Gợi ý kết nối',
  approve: 'Duyệt',
  reject: 'Từ chối',
  accept: 'Chấp nhận',
  decline: 'Từ chối',
  cancel: 'Huỷ',
  claim: 'Nhận việc',
  reassign: 'Chuyển giao',
  notify: 'Gửi thông báo',
  view: 'Xem',
  monitor: 'Theo dõi',
  terminate: 'Kết thúc',
  auto_disable_rate_limit: 'Tự tắt giới hạn tần suất',
}

/** Nhãn tiếng Việt cho `entity` của audit log. */
const ENTITY_LABELS = {
  user: 'Người dùng',
  client: 'Khách hàng',
  user_e2e_key: 'Khoá mã hoá E2E',

  chat_message: 'Tin nhắn',
  chat_messages: 'Tin nhắn',
  chat_thread: 'Cuộc trò chuyện',
  chat_threads: 'Cuộc trò chuyện',

  handout_definition: 'Định nghĩa handout',
  handouts: 'Tài liệu handout',

  quiz: 'Bài kiểm tra',
  quiz_questions: 'Ngân hàng câu hỏi',
  quiz_assignment: 'Bài kiểm tra được giao',

  treatment_curriculum: 'Chương trình giảng dạy',
  treatment_curricula: 'Chương trình giảng dạy',
  curriculum_template: 'Mẫu chương trình',
  enrollment: 'Ghi danh',

  therapy_session: 'Buổi trị liệu',
  therapy_sessions: 'Buổi trị liệu',
  session_room: 'Phòng buổi trị liệu',

  alert: 'Cảnh báo',
  alerts: 'Cảnh báo',
  crisis_detection: 'Phát hiện khủng hoảng',
  safety_plan: 'Kế hoạch an toàn',
  clinical_records: 'Hồ sơ lâm sàng',
  connection_request: 'Yêu cầu kết nối',
  connection_requests: 'Yêu cầu kết nối',

  exercise: 'Bài tập',
  mood_log: 'Nhật ký tâm trạng',
  phq9_assessment: 'Đánh giá PHQ-9',

  notification_log: 'Nhật ký thông báo',
  notification_logs: 'Nhật ký thông báo',
  rate_limit_settings: 'Cấu hình giới hạn tần suất',
  refresh_tokens: 'Refresh token',

  audit: 'Nhật ký audit',
  audit_logs: 'Nhật ký audit',
}

/**
 * Nhãn tiếng Việt của một action.
 *
 * @param {string | null | undefined} action
 * @returns {string} nhãn tiếng Việt, hoặc khoá gốc nếu chưa có nhãn.
 */
export function actionLabel(action) {
  if (!action) return 'Hệ thống'
  return ACTION_LABELS[action] ?? action
}

/**
 * Nhãn tiếng Việt của một entity.
 *
 * @param {string | null | undefined} entity
 * @returns {string} nhãn tiếng Việt, hoặc khoá gốc nếu chưa có nhãn.
 */
export function entityLabel(entity) {
  if (!entity) return '—'
  return ENTITY_LABELS[entity] ?? entity
}

/**
 * Action đã có nhãn tiếng Việt hay chưa?
 *
 * @param {string | null | undefined} action
 * @returns {boolean}
 */
export function isKnownAction(action) {
  return Boolean(action) && Object.hasOwn(ACTION_LABELS, action)
}

/**
 * Entity đã có nhãn tiếng Việt hay chưa?
 *
 * @param {string | null | undefined} entity
 * @returns {boolean}
 */
export function isKnownEntity(entity) {
  return Boolean(entity) && Object.hasOwn(ENTITY_LABELS, entity)
}
