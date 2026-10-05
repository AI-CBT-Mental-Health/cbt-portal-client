/**
 * @file GAD-7 — **nội dung bảng hỏi** (không phải logic chấm điểm).
 *
 * Chấm điểm đã chuyển lên BE: `POST /clients/:id/gad7/score` chạy `scoreGad7`
 * rồi ghi `gad7_assessments` + `gad7_responses`. Cùng lý do với PHQ-9 — điểm
 * sàng lọc phải nằm trong DB để tham vấn viên đọc được lịch sử lo âu của bệnh
 * nhân, không chỉ tồn tại trong RAM của một tab trình duyệt.
 *
 * File này giữ **7 câu hỏi + 4 lựa chọn** để render form, và hàm ánh xạ
 * mức độ để hiển thị lại kết quả đã lưu.
 *
 * Mức độ (Spitzer et al. 2006): 0-4 tối thiểu, 5-9 nhẹ, 10-14 trung bình,
 * 15-21 nặng. Tổng 0-21.
 */

export const GAD7_QUESTIONS = [
  { id: 'q1', text: 'Cảm thấy lo lắng, hồi hộp hoặc bồn chồn.' },
  { id: 'q2', text: 'Không thể ngừng hoặc kiểm soát lo lắng.' },
  { id: 'q3', text: 'Lo lắng quá nhiều về nhiều thứ.' },
  { id: 'q4', text: 'Khó thư giãn.' },
  { id: 'q5', text: 'Khó ngồi yên do lo lắng.' },
  { id: 'q6', text: 'Trở nên bực bội hoặc dễ kích động.' },
  { id: 'q7', text: 'Cảm thấy sợ hãi như thể điều tệ đại sắp xảy ra.' },
]

export const GAD7_OPTIONS = [
  { value: 0, label: 'Không có' },
  { value: 1, label: 'Vài ngày' },
  { value: 2, label: 'Hơn nửa số ngày' },
  { value: 3, label: 'Gần như mỗi ngày' },
]

/** Tổng điểm tối đa — dùng validate form trước khi gửi lên server. */
export const GAD7_MAX_SCORE = GAD7_QUESTIONS.length * 3

/**
 * Mức độ theo điểm — nguồn duy nhất của nhãn/màu tiếng Việt phía client.
 *
 * @param {number} score
 * @returns {{level: string, label: string, color: string, description: string}}
 */
export function gad7SeverityFromScore(score) {
  const s = Number(score) || 0
  if (s <= 4) {
    return {
      level: 'minimal',
      label: 'Tối thiểu',
      color: '#10b981',
      description: 'Mức lo âu tối thiểu, không đáng lo ngại về lâm sàng.',
    }
  }
  if (s <= 9) {
    return {
      level: 'mild',
      label: 'Nhẹ',
      color: '#84cc16',
      description: 'Lo âu nhẹ. Có thể tự xử lý bằng kỹ thuật thư giãn.',
    }
  }
  if (s <= 14) {
    return {
      level: 'moderate',
      label: 'Trung bình',
      color: '#f59e0b',
      description: 'Lo âu trung bình. Nên tham vấn chuyên gia.',
    }
  }
  if (s <= 17) {
    return {
      level: 'moderately-severe',
      label: 'Trung bình nặng',
      color: '#f97316',
      description: 'Lo âu nặng. Cần can thiệp trị liệu.',
    }
  }
  return {
    level: 'severe',
    label: 'Rất nặng',
    color: '#ef4444',
    description: 'Lo âu rất nặng. Cần đánh giá chuyên môn ngay.',
  }
}
