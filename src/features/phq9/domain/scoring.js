/**
 * @file PHQ-9 — **nội dung bảng hỏi** (không phải logic chấm điểm).
 *
 * Chấm điểm đã chuyển lên BE: `POST /clients/:id/phq9/score` chạy `scorePhq9`
 * rồi ghi `phq9_assessments` + `phq9_responses`. Vì sao:
 *  - Điểm sàng lọc là dữ liệu lâm sàng bệnh nhân; nếu chỉ chấm trong trình
 *    duyệt thì bác sĩ mở hồ sơ sẽ thấy `phq9_score = 0` dù bệnh nhân đã làm
 *    bài. Chấm ở FE đồng nghĩa dữ liệu không tồn tại.
 *  - Hai bản `scorePhq9` (FE + BE) chỉ cần một nguồn chuẩn.
 *
 * File này giữ lại **9 câu hỏi + 4 lựa chọn** vì đó là nội dung form để render,
 * và hàm ánh xạ ngược mức độ để vẽ màu khi cần hiển thị kết quả đã lưu (BE
 * trả `severity: 'moderate'`, không trả label tiếng Việt dài).
 *
 * Mức độ (Kroenke & Spitzer 2001): 0-4 không, 5-9 nhẹ, 10-14 trung bình,
 * 15-19 trung bình nặng, 20-27 nặng. Câu 9 ≥ 1 → cờ khủng hoảng.
 */

export const PHQ9_QUESTIONS = [
  { id: 'q1', text: 'Ít hứng thú hoặc ít niềm vui khi làm việc gì đó.' },
  { id: 'q2', text: 'Cảm thấy buồn, chán nản, hoặc tuyệt vọng.' },
  { id: 'q3', text: 'Khó ngủ, ngủ không sâu, hoặc ngủ quá nhiều.' },
  { id: 'q4', text: 'Cảm thấy mệt mỏi hoặc thiếu năng lượng.' },
  { id: 'q5', text: 'Ăn không ngon, hoặc ăn quá nhiều.' },
  {
    id: 'q6',
    text: 'Cảm thấy tệ về bản thân — hoặc cảm thấy mình thất bại, hoặc đã làm thất vọng bản thân hoặc gia đình.',
  },
  { id: 'q7', text: 'Khó tập trung vào việc gì đó, ví dụ đọc báo hoặc xem TV.' },
  {
    id: 'q8',
    text: 'Cử động hoặc nói năng chậm đến mức người khác nhận ra. Hoặc ngược lại, bồn chồn, bứt rứt hơn bình thường.',
  },
  { id: 'q9', text: 'Có ý nghĩ rằng thà chết còn hơn, hoặc ý nghĩ tự làm hại mình theo cách nào đó.' },
]

export const PHQ9_OPTIONS = [
  { value: 0, label: 'Không có' },
  { value: 1, label: 'Vài ngày' },
  { value: 2, label: 'Hơn nửa số ngày' },
  { value: 3, label: 'Gần như mỗi ngày' },
]

/** Tổng số câu — dùng để validate form trước khi gửi lên server. */
export const PHQ9_MAX_SCORE = PHQ9_QUESTIONS.length * 3

/**
 * Mức độ theo điểm số — dùng để hiển thị lại kết quả đã lưu.
 *
 * BE lưu `severity` dạng chuỗi (`'moderate'`) trong DB; hàm này là nguồn duy
 * nhất của nhãn/màu tiếng Việt nên không lệch với bản chấm ở server.
 *
 * @param {number} score
 * @returns {{level: string, label: string, color: string, description: string}}
 */
export function phq9SeverityFromScore(score) {
  const s = Number(score) || 0
  if (s <= 4) {
    return {
      level: 'none',
      label: 'Tối thiểu',
      color: '#10b981',
      description: 'Bạn hiện không có dấu hiệu trầm cảm đáng lo ngại.',
    }
  }
  if (s <= 9) {
    return {
      level: 'mild',
      label: 'Nhẹ',
      color: '#84cc16',
      description: 'Có dấu hiệu nhẹ. Theo dõi và áp dụng các kỹ thuật tự chăm sóc.',
    }
  }
  if (s <= 14) {
    return {
      level: 'moderate',
      label: 'Trung bình',
      color: '#f59e0b',
      description: 'Trầm cảm trung bình. Nên tham vấn với chuyên gia.',
    }
  }
  if (s <= 19) {
    return {
      level: 'moderately-severe',
      label: 'Trung bình nặng',
      color: '#f97316',
      description: 'Trầm cảm trung bình nặng. Cần can thiệp trị liệu ngay.',
    }
  }
  return {
    level: 'severe',
    label: 'Nặng',
    color: '#ef4444',
    description: 'Trầm cảm nặng. Cần trị liệu chuyên sâu và có thể cân nhắc dùng thuốc.',
  }
}

/**
 * Cờ khủng hoảng từ điểm số **đã lưu**.
 *
 * Thay cho `scorePhq9().crisis`: sau khi server chấm xong, kết quả trả về có
 * sẵn `crisis` (do BE suy ra từ câu 9). Hàm này chỉ phục vụ chỗ chỉ có điểm
 * mà không có cờ — ví dụ bản tóm tắt hồ sơ từ `GET /clients`.
 *
 * @param {{score?: number, crisis?: boolean}} result
 * @returns {boolean}
 */
export function isCrisisPhq9(result) {
  if (!result) return false
  if (typeof result.crisis === 'boolean') return result.crisis
  return Number(result.score) >= 15
}
