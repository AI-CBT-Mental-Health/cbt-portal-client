/**
 * @file PHQ-9 scoring — pure domain logic, port từ public/js/ai/phq9Scoring.js.
 * 9 câu hỏi sàng lọc trầm cảm (Patient Health Questionnaire). Mỗi câu 0-3; tổng 0-27.
 * Mức độ (Kroenke & Spitzer 2001): 0-4 none, 5-9 mild, 10-14 moderate, 15-19 mod-severe, 20-27 severe.
 * Câu 9 ("ý nghĩ tự làm hại") ≥ 1 → CRISIS FLAG.
 */

export const PHQ9_QUESTIONS = [
  { id: 'q1', text: 'Ít hứng thú hoặc ít niềm vui khi làm việc gì đó.' },
  { id: 'q2', text: 'Cảm thấy buồn, chán nản, hoặc tuyệt vọng.' },
  { id: 'q3', text: 'Khó ngủ, ngủ không sâu, hoặc ngủ quá nhiều.' },
  { id: 'q4', text: 'Cảm thấy mệt mỏi hoặc thiếu năng lượng.' },
  { id: 'q5', text: 'Ăn không ngon, hoặc ăn quá nhiều.' },
  { id: 'q6', text: 'Cảm thấy tệ về bản thân — hoặc cảm thấy mình thất bại, hoặc đã làm thất vọng bản thân hoặc gia đình.' },
  { id: 'q7', text: 'Khó tập trung vào việc gì đó, ví dụ đọc báo hoặc xem TV.' },
  { id: 'q8', text: 'Cử động hoặc nói năng chậm đến mức người khác nhận ra. Hoặc ngược lại, bồn chồn, bứt rứt hơn bình thường.' },
  { id: 'q9', text: 'Có ý nghĩ rằng thà chết còn hơn, hoặc ý nghĩ tự làm hại mình theo cách nào đó.' },
]

export const PHQ9_OPTIONS = [
  { value: 0, label: 'Không có' },
  { value: 1, label: 'Vài ngày' },
  { value: 2, label: 'Hơn nửa số ngày' },
  { value: 3, label: 'Gần như mỗi ngày' },
]

/** @returns {{level: string, label: string, color: string, description: string}} */
export function phq9SeverityFromScore(score) {
  if (score <= 4) return { level: 'none', label: 'Tối thiểu', color: '#10b981', description: 'Bạn hiện không có dấu hiệu trầm cảm đáng lo ngại.' }
  if (score <= 9) return { level: 'mild', label: 'Nhẹ', color: '#84cc16', description: 'Có dấu hiệu nhẹ. Theo dõi và áp dụng các kỹ thuật tự chăm sóc.' }
  if (score <= 14) return { level: 'moderate', label: 'Trung bình', color: '#f59e0b', description: 'Trầm cảm trung bình. Nên tham vấn với chuyên gia.' }
  if (score <= 19) return { level: 'moderately-severe', label: 'Trung bình nặng', color: '#f97316', description: 'Trầm cảm trung bình nặng. Cần can thiệp trị liệu ngay.' }
  return { level: 'severe', label: 'Nặng', color: '#ef4444', description: 'Trầm cảm nặng. Cần trị liệu chuyên sâu và có thể cân nhắc dùng thuốc.' }
}

/**
 * @param {Record<string, number>} answers
 * @returns {{score: number, severity: object, crisis: boolean, recommendations: string[]}}
 */
export function scorePhq9(answers) {
  let total = 0
  let crisisFlag = false
  for (const q of PHQ9_QUESTIONS) {
    const v = Number(answers[q.id] || 0)
    total += v
    if (q.id === 'q9' && v >= 1) crisisFlag = true
  }
  const sev = phq9SeverityFromScore(total)
  return {
    score: total,
    severity: sev,
    crisis: crisisFlag,
    recommendations: buildPhq9Recommendations(sev.level, crisisFlag),
  }
}

function buildPhq9Recommendations(level, crisis) {
  const recs = []
  if (crisis) {
    recs.push('Ngay lập tức liên hệ đường dây khẩn cấp: 111 (Tổng đài quốc gia bảo vệ trẻ em) hoặc 115 (Cấp cứu).')
    recs.push('Chia sẻ với người thân hoặc bạn bè đáng tin cậy về cảm xúc của bạn.')
  }
  if (level === 'none') {
    recs.push('Tiếp tục duy trì lối sống lành mạnh: tập thể dục, ngủ đủ giấc, ăn uống cân bằng.')
    recs.push('Khám phá thư viện bài viết CBT để phòng ngừa.')
  } else if (level === 'mild') {
    recs.push('Bắt đầu với chương trình "Khởi đầu 4 tuần" để làm quen với CBT.')
    recs.push('Thực hành mindfulness 10 phút mỗi ngày.')
    recs.push('Đánh giá lại sau 4 tuần.')
  } else if (level === 'moderate') {
    recs.push('Đăng ký 1-1 với tham vấn viên chuyên về trầm cảm.')
    recs.push('Cân nhắc chương trình 8 tuần về trầm cảm.')
    recs.push('Duy trì activity scheduling và mood log hằng ngày.')
  } else if (level === 'moderately-severe') {
    recs.push('Ưu tiên đặt lịch với tham vấn viên trong tuần này.')
    recs.push('Chương trình trị liệu sâu 8+ tuần được khuyến nghị.')
    recs.push('Thông báo cho người thân về kế hoạch điều trị để có hỗ trợ.')
  } else if (level === 'severe') {
    recs.push('Yêu cầu can thiện ngay. Cân nhắc khám bác sĩ tâm thần.')
    recs.push('Trị liệu kết hợp thuốc + CBT.')
    recs.push('Không ở một mình — nhờ người thân ở bên cạnh.')
  }
  return recs
}