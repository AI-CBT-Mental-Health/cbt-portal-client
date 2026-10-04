/**
 * @file AI Quiz Generator — pure module, no React/axios.
 * Tạo multiple-choice questions từ handout content.
 * Question bank seeded từ PDF Brief CBT Provider Guide.
 */

/**
 * Seeded question bank — từ PDF content.
 * Categories: cognitive-distortions, thought-record, PMR, deep-breathing,
 * imagery, ABC, SOLVED, exposure, agenda-setting, general-cbt.
 */
const QUESTION_BANK = [
  // ===== Cognitive Distortions =====
  {
    id: 'q-distortions-001',
    category: 'cognitive-distortions',
    question: 'Suy nghĩ "Nếu con mình làm điều xấu thì mình là cha mẹ tệ" thuộc distortion nào?',
    options: ['Catastrophizing', 'All-or-Nothing Thinking', 'Mind Reading', 'Labeling'],
    correctIndex: 1,
    explanation: 'All-or-Nothing Thinking (suy nghĩ nhị nguyên) — chỉ thấy 2 cực: hoàn hảo hoặc tệ hại.',
  },
  {
    id: 'q-distortions-002',
    category: 'cognitive-distortions',
    question: '"Nếu mình trượt kỳ thi, cuộc đời mình sẽ kết thúc" là ví dụ của:',
    options: ['Overgeneralization', 'Personalization', 'Catastrophizing', 'Emotional Reasoning'],
    correctIndex: 2,
    explanation: 'Catastrophizing (thảm họa hóa) — dự đoán chỉ có kết quả tiêu cực nhất.',
  },
  {
    id: 'q-distortions-003',
    category: 'cognitive-distortions',
    question: 'Distortion "Tôi cảm thấy vậy nên chắc chắn nó đúng" được gọi là:',
    options: ['Mental Filter', 'Emotional Reasoning', 'Disqualifying Positive', 'Should Statements'],
    correctIndex: 1,
    explanation: 'Emotional Reasoning (lý luận theo cảm xúc) — dùng cảm xúc thay cho sự thật.',
  },
  {
    id: 'q-distortions-004',
    category: 'cognitive-distortions',
    question: 'Tổng cộng có bao nhiêu Unhelpful Thinking Styles (Cognitive Distortions)?',
    options: ['7', '9', '11', '15'],
    correctIndex: 2,
    explanation: '11 distortions (Provider Guide p.144): All-or-Nothing, Catastrophizing, Disqualifying Positive, Emotional Reasoning, Labeling, Magnification/Minimization, Mental Filter, Mind Reading, Overgeneralization, Personalization, Should/Must Statements.',
  },
  {
    id: 'q-distortions-005',
    category: 'cognitive-distortions',
    question: '"Chồng không hôn mình khi về → chắc anh ấy không yêu mình nữa" là:',
    options: ['Mind Reading', 'Overgeneralization', 'Personalization', 'Labeling'],
    correctIndex: 1,
    explanation: 'Overgeneralization (khái quát hóa) — rút ra kết luận chung từ một sự kiện đơn lẻ.',
  },
  {
    id: 'q-distortions-006',
    category: 'cognitive-distortions',
    question: '"Mình phải đạt điểm A hết thì mới là sinh viên giỏi" thuộc:',
    options: ['Should/Must Statements', 'Labeling', 'Magnification', 'Mental Filter'],
    correctIndex: 0,
    explanation: 'Should/Must Statements — áp đặt kỳ vọng cứng nhắc về bản thân hoặc người khác.',
  },
  {
    id: 'q-distortions-007',
    category: 'cognitive-distortions',
    question: '"Nhà bẩn khi bạn đến → chắc họ nghĩ mình ở bẩn" là:',
    options: ['Personalization', 'Mind Reading', 'Labeling', 'Catastrophizing'],
    correctIndex: 1,
    explanation: 'Mind Reading (đọc ý nghĩ) — tin rằng mình biết người khác nghĩ gì.',
  },
  // ===== Thought Record =====
  {
    id: 'q-thought-record-001',
    category: 'thought-record',
    question: 'Thought Record 3-cột gồm những cột nào?',
    options: [
      'Tình huống - Suy nghĩ - Cảm xúc',
      'Tình huống - Hành vi - Kết quả',
      'Vấn đề - Mục tiêu - Hành động',
      'Trước - Trong - Sau',
    ],
    correctIndex: 0,
    explanation: '3 cột cơ bản: (1) Situation, (2) Automatic Thought, (3) Emotion & Mood.',
  },
  {
    id: 'q-thought-record-002',
    category: 'thought-record',
    question: 'Thought Record 7-cột thêm 4 cột nào so với 3-cột?',
    options: [
      'Goal - Plan - Review - Summary',
      'Evidence For - Evidence Against - Alternative Thought - Re-rate Mood',
      'Trigger - Body - Mind - Behavior',
      'Date - Time - Place - Witness',
    ],
    correctIndex: 1,
    explanation: '7-cột thêm: (4) Evidence FOR, (5) Evidence AGAINST, (6) Alternative Thought, (7) Re-rate Mood (0-100).',
  },
  {
    id: 'q-thought-record-003',
    category: 'thought-record',
    question: 'Khi đánh giá "Alternative Thought" trong 7-cột, yếu tố nào quan trọng nhất?',
    options: [
      'Phải dài ít nhất 3 câu',
      'Phải dựa trên bằng chứng (evidence) và cân bằng hơn suy nghĩ ban đầu',
      'Phải lạc quan tuyệt đối',
      'Phải trích dẫn từ sách',
    ],
    correctIndex: 1,
    explanation: 'Alternative Thought phải dựa trên Evidence For/Against đã ghi ở cột 4-5, và cân bằng hơn suy nghĩ tự động ban đầu.',
  },
  {
    id: 'q-thought-record-004',
    category: 'thought-record',
    question: '"Hot Thought" là gì?',
    options: [
      'Suy nghĩ tức thì nhất, gây cảm xúc mạnh nhất',
      'Suy nghĩ về thời tiết nóng',
      'Suy nghĩ về người yêu cũ',
      'Suy nghĩ tích cực nhất',
    ],
    correctIndex: 0,
    explanation: 'Hot Thought = suy nghĩ tự động có cường độ cảm xúc cao nhất, là target để challenging.',
  },
  // ===== PMR =====
  {
    id: 'q-pmr-001',
    category: 'PMR',
    question: 'Progressive Muscle Relaxation (PMR) bao gồm bao nhiêu nhóm cơ chính?',
    options: ['5', '8', '16', '20'],
    correctIndex: 2,
    explanation: 'PMR theo Provider Guide p.154 bao gồm 16 nhóm cơ (8 vùng × 2 bên: dominant/nondominant arm, leg, + forehead/jaw, neck, shoulders/chest).',
  },
  {
    id: 'q-pmr-002',
    category: 'PMR',
    question: 'Khi thực hành PMR, sau khi căng cơ nên làm gì?',
    options: [
      'Thở ra mạnh rồi thư giãn cơ',
      'Nhảy sang nhóm cơ khác ngay',
      'Tiếp tục căng thêm',
      'Mở mắt và đứng dậy',
    ],
    correctIndex: 0,
    explanation: 'Sau khi căng cơ ~5-7 giây, thở ra, thư giãn cơ trong 20-30 giây, cảm nhận sự khác biệt.',
  },
  {
    id: 'q-pmr-003',
    category: 'PMR',
    question: 'Bệnh nhân nào KHÔNG nên dùng relaxation techniques theo PDF?',
    options: [
      'Bệnh nhân lo âu nhẹ',
      'Bệnh nhân trầm cảm có fatigue',
      'Bệnh nhân mất ngủ',
      'Bệnh nhân stress công việc',
    ],
    correctIndex: 1,
    explanation: 'Provider Guide p.119: "Không phù hợp với bệnh nhân trầm cảm nặng có fatigue và thiếu motivation, trừ khi có nhu cầu cụ thể."',
  },
  // ===== Deep Breathing =====
  {
    id: 'q-deepbreath-001',
    category: 'deep-breathing',
    question: 'Kỹ thuật 4-7-8 bao gồm:',
    options: [
      'Hít 4 giây - Giữ 7 giây - Thở ra 8 giây',
      'Hít 7 giây - Giữ 4 giây - Thở ra 8 giây',
      'Hít 4 giây - Thở ra 7 giây - Giữ 8 giây',
      'Hít 8 giây - Giữ 4 giây - Thở ra 7 giây',
    ],
    correctIndex: 0,
    explanation: '4-7-8: hít vào mũi 4 giây, giữ 7 giây, thở ra miệng 8 giây.',
  },
  {
    id: 'q-deepbreath-002',
    category: 'deep-breathing',
    question: 'Tay nên đặt ở đâu khi tập deep-breathing đúng cách?',
    options: [
      'Hai tay để trên đùi',
      'Một tay trên bụng (trên rốn 1 inch), một tay trên ngực',
      'Hai tay chắp trước ngực',
      'Tay phải trên trán, tay trái sau lưng',
    ],
    correctIndex: 1,
    explanation: 'Một tay trên bụng (để cảm nhận bụng phồng), một tay trên ngực (giữ yên để đảm bảo thở sâu, không thở ngực).',
  },
  // ===== ABC Functional Analysis =====
  {
    id: 'q-abc-001',
    category: 'ABC',
    question: 'ABC trong Functional Analysis là viết tắt của:',
    options: [
      'Action - Behavior - Consequence',
      'Antecedent - Behavior - Consequence (Short & Long-term)',
      'Awareness - Belief - Choice',
      'Anchor - Bridge - Closure',
    ],
    correctIndex: 1,
    explanation: 'Antecedent (điều kiện trước) → Behavior (hành vi) → Short-term Consequence → Long-term Consequence.',
  },
  {
    id: 'q-abc-002',
    category: 'ABC',
    question: 'Hậu quả ngắn hạn vs dài hạn quan trọng vì:',
    options: [
      'Hậu quả ngắn hạn thường âm, dài hạn thường dương (vòng xoắn)',
      'Giống nhau',
      'Chỉ cần hậu quả ngắn hạn',
      'Hậu quả dài hạn không quan trọng',
    ],
    correctIndex: 0,
    explanation: 'Nhiều hành vi tiêu cực có hậu quả ngắn hạn tích cực (giảm đau tạm thời) nhưng dài hạn tiêu cực (duy trì vấn đề) — đây là cốt lõi của behavioral analysis.',
  },
  // ===== SOLVED =====
  {
    id: 'q-solved-001',
    category: 'SOLVED',
    question: 'SOLVED là viết tắt của 6 bước nào?',
    options: [
      'S-Open-List-Verify-Enact-Decide',
      'Specify-Open mind-List solutions-Verify-Enact-Decide if worked',
      'Sort-Order-Look-View-Evaluate-Do',
      'Situation-Options-Look-Variables-Effect-Decision',
    ],
    correctIndex: 1,
    explanation: 'S=Specify problem, O=Open mind, L=List solutions, V=Verify (chọn), E=Enact (thực hiện), D=Decide if worked.',
  },
  {
    id: 'q-solved-002',
    category: 'SOLVED',
    question: 'Problem solving phù hợp nhất khi:',
    options: [
      'Vấn đề là thay đổi được và có thể operationalize',
      'Vấn đề không thể thay đổi (mất người thân)',
      'Cảm xúc quá mạnh',
      'Bệnh nhân từ chối nói chuyện',
    ],
    correctIndex: 0,
    explanation: 'Provider Guide p.112: "Problem solving works best when a practical solution is available" — vấn đề changeable + specific.',
  },
  // ===== Exposure =====
  {
    id: 'q-exposure-001',
    category: 'exposure',
    question: 'Exposure Therapy dựa trên lý thuyết:',
    options: [
      'Classical conditioning - habituation',
      'Operant conditioning - reinforcement',
      'Psychoanalysis',
      'Humanistic',
    ],
    correctIndex: 0,
    explanation: 'Exposure dựa trên classical conditioning: fear liên kết với stimuli trung tính. Lặp lại confrontation giúp giảm conditioned anxiety qua habituation.',
  },
  {
    id: 'q-exposure-002',
    category: 'exposure',
    question: 'SUD trong Exposure Hierarchy là gì?',
    options: [
      'Subjective Units of Distress (0-100)',
      'Standard Usage Dose',
      'Survey of Unhelpful Distortions',
      'Self-Understanding Diagnostic',
    ],
    correctIndex: 0,
    explanation: 'SUD = Subjective Units of Distress, đánh giá 0-100. Bệnh nhân xếp hạng từng tình huống sợ trong hierarchy.',
  },
  {
    id: 'q-exposure-003',
    category: 'exposure',
    question: 'Khi xây dựng Fear Hierarchy, bệnh nhân nên bắt đầu từ:',
    options: [
      'Bậc cao nhất (SUD 90-100) để nhanh hết sợ',
      'Bậc thấp nhất (SUD 10-30) để tạo thắng lợi ban đầu',
      'Bậc giữa (SUD 50)',
      'Không quan trọng thứ tự',
    ],
    correctIndex: 1,
    explanation: 'Bắt đầu từ bậc thấp để tạo self-efficacy + habituation trước khi lên bậc cao.',
  },
  // ===== General CBT =====
  {
    id: 'q-general-001',
    category: 'general-cbt',
    question: 'Brief CBT thường kéo dài bao nhiêu buổi?',
    options: ['1-3 buổi', '4-8 buổi', '12-20 buổi', '50+ buổi'],
    correctIndex: 1,
    explanation: 'Brief CBT: 4-8 buổi (Provider Guide p.7), nén từ 12-20 buổi của CBT truyền thống.',
  },
  {
    id: 'q-general-002',
    category: 'general-cbt',
    question: 'Mỗi buổi trị liệu Brief CBT thường kéo dài bao lâu?',
    options: ['15-20 phút', '30 phút', '45-50 phút', '2 giờ'],
    correctIndex: 2,
    explanation: '45-50 phút (Provider Guide p.7).',
  },
  {
    id: 'q-general-003',
    category: 'general-cbt',
    question: 'Bridging Sessions worksheet được hoàn thành khi nào?',
    options: [
      'Cuối buổi trị liệu',
      'Trước buổi trị liệu (tại phòng chờ) để chuẩn bị agenda',
      'Giữa buổi trị liệu',
      'Sau 1 tuần',
    ],
    correctIndex: 1,
    explanation: 'Provider Guide p.66: "This worksheet is to be completed by the patient prior to beginning the session (e.g., in the waiting room)."',
  },
  {
    id: 'q-general-004',
    category: 'general-cbt',
    question: 'Agenda setting nên được thực hiện trong khoảng thời gian nào?',
    options: [
      '5 phút đầu',
      '10 phút đầu mỗi buổi',
      'Cuối buổi trước',
      'Cả buổi',
    ],
    correctIndex: 1,
    explanation: 'Provider Guide p.62: "An agenda should be set within the first 10 minutes of every session."',
  },
  {
    id: 'q-general-005',
    category: 'general-cbt',
    question: 'CBT giúp bệnh nhân thay đổi cảm xúc bằng cách:',
    options: [
      'Thay đổi thuốc trực tiếp',
      'Thay đổi suy nghĩ và hành vi (vì cảm xúc khó thay đổi trực tiếp)',
      'Thay đổi môi trường sống',
      'Thay đổi DNA',
    ],
    correctIndex: 1,
    explanation: 'CBT premise: "emotions are difficult to change directly, so CBT targets emotions by changing thoughts and behaviors."',
  },
  {
    id: 'q-general-006',
    category: 'general-cbt',
    question: 'Mô hình CBT cơ bản gồm 4 thành phần:',
    options: [
      'Trigger - Response - Reward - Habit',
      'Situation - Thought - Feeling - Behavior',
      'Input - Process - Output - Feedback',
      'Mind - Body - Soul - Spirit',
    ],
    correctIndex: 1,
    explanation: 'Provider Guide p.6: Cognitive Behavioral Model: Situation → Thoughts → Feelings → Behaviors (vòng tròn).',
  },
]

/**
 * Lấy tất cả questions.
 */
export function listAllQuestions() {
  return QUESTION_BANK
}

/**
 * Lấy questions theo category.
 * @param {string} category
 */
export function getQuestionsByCategory(category) {
  return QUESTION_BANK.filter((q) => q.category === category)
}

/**
 * Lấy unique categories.
 */
export function getQuestionCategories() {
  return [...new Set(QUESTION_BANK.map((q) => q.category))]
}

/**
 * Generate quiz: random N questions từ bank.
 * @param {object} options — { count: 5, categories: ['cognitive-distortions', 'thought-record'], excludeIds: [] }
 * @returns {object[]}
 */
export function generateQuiz(options = {}) {
  const { count = 5, categories = null, excludeIds = [] } = options
  let pool = QUESTION_BANK.filter((q) => !excludeIds.includes(q.id))
  if (categories?.length) {
    pool = pool.filter((q) => categories.includes(q.category))
  }
  // Shuffle
  pool = [...pool].sort(() => Math.random() - 0.5)
  return pool.slice(0, count)
}

/**
 * Generate quiz cho một client group dựa trên completed handouts.
 * Match categories với handout IDs.
 * @param {string[]} completedHandoutIds
 * @param {number} nQuestions
 * @returns {object[]}
 */
export function generateQuizFromHandouts(completedHandoutIds, nQuestions = 5) {
  const categories = new Set()
  for (const id of completedHandoutIds) {
    if (id.includes('thought-record') || id.includes('unhelpful') || id.includes('helpful-questions') || id.includes('pros-cons')) {
      categories.add('cognitive-distortions')
      categories.add('thought-record')
    }
    if (id.includes('abc-functional')) {
      categories.add('ABC')
    }
    if (id.includes('tensing-pmr')) {
      categories.add('PMR')
    }
    if (id.includes('deep-breathing')) {
      categories.add('deep-breathing')
    }
    if (id.includes('solved')) {
      categories.add('SOLVED')
    }
    if (id.includes('exposure')) {
      categories.add('exposure')
    }
    if (id.includes('mood-monitoring') || id.includes('rating-moods')) {
      categories.add('general-cbt')
    }
  }
  if (categories.size === 0) {
    categories.add('general-cbt')
  }
  return generateQuiz({ count: nQuestions, categories: [...categories] })
}

/**
 * Score một quiz submission.
 * @param {object[]} questions
 * @param {Record<string, number>} answers — { 'q-id': selectedIndex }
 * @returns {{score: number, maxScore: number, percentage: number, correct: string[], incorrect: string[]}}
 */
export function scoreQuiz(questions, answers) {
  let correct = 0
  const correctIds = []
  const incorrectIds = []
  for (const q of questions) {
    if (answers?.[q.id] === q.correctIndex) {
      correct++
      correctIds.push(q.id)
    } else {
      incorrectIds.push(q.id)
    }
  }
  return {
    score: correct,
    maxScore: questions.length,
    percentage: questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0,
    correct: correctIds,
    incorrect: incorrectIds,
  }
}

/**
 * Trả về feedback tổng quát dựa trên percentage.
 */
export function quizFeedback(percentage) {
  if (percentage >= 90) return 'Xuất sắc! Bạn đã nắm vững các khái niệm CBT.'
  if (percentage >= 70) return 'Làm tốt! Một vài chỗ cần ôn lại.'
  if (percentage >= 50) return 'Đạt yêu cầu cơ bản. Hãy xem lại handouts liên quan.'
  return 'Cần ôn tập thêm. Hãy thảo luận với tham vấn viên.'
}
