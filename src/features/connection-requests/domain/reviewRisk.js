/**
 * @file reviewRisk — cờ khủng hoảng của hồ sơ chờ duyệt.
 *
 * ## Vì sao cần hàm riêng
 *
 * Cờ khủng hoảng từng chỉ đến từ một trường duy nhất do bệnh nhân tự khai khi
 * làm bảng hỏi. Luồng 5P bỏ bảng hỏi: bệnh nhân kể câu chuyện, server
 * sinh formulation và **overlay** câu trả lời an toàn của bệnh nhân vào đó.
 *
 * Nếu chỉ nhìn một nguồn, một ca `riskAssessment.level = 'high'` sẽ không
 * bao giờ bật cờ — tức là ca nguy hiểm nhất lại không được ưu tiên. Vì vậy cờ
 * phải tính từ CẢ HAI nguồn.
 *
 * ## Vì sao dùng lại `isUrgentRisk`
 *
 * Phần "formulation có cần ưu tiên không" đã có sẵn ở
 * `features/intake/domain/intakeFlow.js` (`isUrgentRisk`). Hai hàm cùng trả lời
 * một câu hỏi lâm sàng thì phải là MỘT hàm — nếu không, khi server thêm mức
 * rủi ro mới mà chỉ sửa một trong hai, màn hình duyệt sẽ âm thầm bỏ sót các
 * ca nguy hiểm nhất.
 *
 * ## Vì sao `unknown` KHÔNG phải là an toàn
 *
 * `level='unknown'` nghĩa là **chưa biết**, không phải "đã đánh giá là an toàn".
 * Hàm này không bật cờ cho `unknown` (đúng — không phải khủng hoảng), nhưng
 * UI cũng không được hiển thị `unknown` như kết luận "không có vấn đề". Việc
 * đó thuộc về chỗ hiển thị, không thuộc về hàm này.
 *
 * @file features/connection-requests/domain/reviewRisk.js
 */

import { isUrgentRisk } from '@/features/intake/domain/intakeFlow'

/**
 * Ca có cờ khủng hoảng hay không.
 *
 * HAI nguồn: câu trả lời an toàn tức thì của bệnh nhân (`safetyAnswer ===
 * 'yes'`) và mức rủi ro trong bản nháp 5P. Thiếu một nguồn không làm mất nguồn
 * kia.
 *
 * @param {object|null|undefined} intake — tóm tắt intake trong hàng đợi duyệt.
 * @returns {boolean}
 */
export function hasCrisisFlag(intake) {
  if (!intake) return false
  // Bản nháp 5P: rủi ro cao hoặc nguy hiểm tức thì.
  if (isUrgentRisk(intake.formulation)) return true
  // Câu trả lời an toàn của bệnh nhân (nguồn trực tiếp, chưa cần AI).
  return intake.safetyAnswer === 'yes'
}

/**
 * Cờ khủng hoảng của một danh sách yêu cầu (dùng cho thẻ thống kê).
 *
 * @param {Array<{intake?: object|null}>} requests
 * @returns {number}
 */
export function countCrisisFlags(requests) {
  if (!Array.isArray(requests)) return 0
  return requests.filter((r) => hasCrisisFlag(r?.intake)).length
}
