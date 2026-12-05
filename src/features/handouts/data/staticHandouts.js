import { CBT_REFERENCE_CATALOG } from '@/features/curricula/data/cbtReferenceCatalog'

const definitions = [
  [
    'cognitive-model',
    'cbt-model',
    'orientation',
    'preparation',
    'Ghi lại một tình huống và mối liên hệ giữa suy nghĩ, cảm xúc, hành vi.',
    [
      'Tình huống cụ thể',
      'Suy nghĩ xuất hiện',
      'Cảm xúc và cường độ',
      'Hành vi hoặc phản ứng cơ thể',
    ],
  ],
  [
    'bridging-sessions',
    'bridging-sessions',
    'session-prep',
    'preparation',
    'Chuẩn bị nội dung trao đổi trước buổi trị liệu.',
    [
      'Điểm chính và điều học được từ buổi trước',
      'Nội dung còn băn khoăn hoặc muốn trao đổi thêm',
      'Khí sắc so với tuần trước',
      'Mục tiêu và vấn đề ưu tiên hôm nay',
      'Bài tập đã thực hành và điều rút ra',
    ],
  ],
  [
    'unhelpful-thinking-styles',
    'unhelpful-thinking-styles',
    'cognitive',
    'practice',
    'Nhận diện kiểu suy nghĩ không hữu ích trong một trải nghiệm cụ thể.',
    [
      'Tình huống và suy nghĩ tự động',
      'Kiểu suy nghĩ: nhị nguyên, thảm họa hóa, bỏ qua điều tích cực, lý luận theo cảm xúc, dán nhãn, phóng đại/thu nhỏ, lọc tiêu cực, đọc ý nghĩ, khái quát hóa, cá nhân hóa, nên/phải',
      'Điều gì giúp bạn nhận ra kiểu suy nghĩ này?',
    ],
  ],
  [
    'thought-record-3col',
    'thought-record-3col',
    'cognitive',
    'practice',
    'Ghi nhận tình huống, suy nghĩ tự động và cảm xúc trước khi tìm cách thay đổi.',
    [
      'Tình huống: chuyện gì, ở đâu, khi nào?',
      'Suy nghĩ tự động và mức độ tin tưởng (1–100)',
      'Cảm xúc và cường độ (1–100)',
    ],
  ],
  [
    'thought-record-7col',
    'thought-record-7col',
    'cognitive',
    'practice',
    'Xem xét bằng chứng để hình thành cách nhìn cân bằng hơn.',
    [
      'Tình huống',
      'Suy nghĩ tự động và mức độ tin tưởng',
      'Cảm xúc và cường độ ban đầu',
      'Bằng chứng ủng hộ suy nghĩ',
      'Bằng chứng không ủng hộ suy nghĩ',
      'Suy nghĩ thay thế cân bằng hơn',
      'Đánh giá lại khí sắc (0–100, từ tệ nhất đến tốt nhất)',
    ],
  ],
  [
    'helpful-questions',
    'helpful-questions',
    'cognitive',
    'practice',
    'Dùng câu hỏi gợi mở để làm rõ tình huống, cảm xúc và suy nghĩ.',
    [
      'Chuyện gì xảy ra, với ai, ở đâu và lúc nào?',
      'Bạn cảm thấy thế nào trước, trong và sau tình huống?',
      'Điều gì đi qua tâm trí? Suy nghĩ nào gây khó chịu nhất?',
      'Nếu điều đó đúng thì có ý nghĩa gì? Có cách nhìn nào khác?',
    ],
  ],
  [
    'abc-functional',
    'functional-assessment-abc',
    'behavioral',
    'preparation',
    'Phân tích điều xảy ra trước hành vi và hệ quả ngắn hạn, dài hạn.',
    [
      'Tiền đề: điều gì xảy ra trước?',
      'Hành vi: bạn đã làm gì?',
      'Hệ quả ngay sau đó hoặc trong giờ tiếp theo',
      'Hệ quả kéo dài về sau',
    ],
  ],
  [
    'mood-behavior-chart',
    'mood-and-behavior',
    'behavioral',
    'practice',
    'Khám phá mối liên hệ giữa mức hoạt động và khí sắc.',
    [
      'Hoạt động giảm đi khi khí sắc thấp',
      'Hoạt động dễ chịu hoặc có ý nghĩa có thể tăng lên',
      'Khí sắc trước và sau hoạt động',
    ],
  ],
  [
    'activities-checklist',
    'activities-checklist',
    'behavioral',
    'practice',
    'Chọn hoạt động phù hợp với sở thích và khả năng hiện tại.',
    [
      'Hoạt động cộng đồng hoặc đi ra ngoài',
      'Giao tiếp và kết nối xã hội',
      'Chăm sóc sức khỏe và vận động',
      'Sở thích, sáng tạo hoặc hoạt động có ý nghĩa',
      'Hoạt động muốn thử và cách bắt đầu',
    ],
  ],
  [
    'mood-monitoring-chart',
    'mood-monitoring-activity-chart',
    'behavioral',
    'practice',
    'Ghi hoạt động theo từng khoảng thời gian, kèm mức lo âu và trầm buồn (0–100).',
    [
      'Ngày và khoảng thời gian',
      'Hoạt động đã thực hiện',
      'Mức lo âu (0–100)',
      'Mức trầm buồn (0–100)',
    ],
  ],
  [
    'solved-problem-solving',
    'solved-problem-solving',
    'problem-solving',
    'practice',
    'Thực hiện các bước SOLVED để giải quyết một vấn đề cụ thể.',
    [
      'S — Chọn vấn đề',
      'O — Liệt kê các cách giải quyết',
      'L — Xem xét lợi và hại',
      'V — Chọn giải pháp phù hợp',
      'E — Thực hiện kế hoạch',
      'D — Đánh giá kết quả',
    ],
  ],
  [
    'pros-cons',
    'pros-and-cons',
    'problem-solving',
    'practice',
    'So sánh lợi ích và bất lợi của các phương án trước khi quyết định.',
    [
      'Vấn đề hoặc quyết định',
      'Phương án thứ nhất: lợi ích và bất lợi',
      'Phương án thứ hai: lợi ích và bất lợi',
      'Điều rút ra và lựa chọn tiếp theo',
    ],
  ],
  [
    'tensing-pmr',
    'tensing-instructions',
    'relaxation',
    'practice',
    'Thực hành nhận biết sự khác biệt giữa căng và thả lỏng cơ theo hướng dẫn của tham vấn viên; tránh gồng vùng đau hoặc chấn thương.',
    [
      'Nhóm cơ đã thực hành',
      'Cảm giác khi căng và khi thả lỏng',
      'Điều cần điều chỉnh hoặc trao đổi với tham vấn viên',
    ],
  ],
  [
    'deep-breathing',
    'deep-breathing',
    'relaxation',
    'practice',
    'Thực hành thở chậm, nhẹ và thoải mái, chú ý chuyển động bụng; trở lại nhịp thở bình thường nếu khó chịu.',
    [
      'Bối cảnh thực hành',
      'Cảm giác trước khi tập',
      'Trải nghiệm trong lúc thở',
      'Cảm giác sau khi tập',
    ],
  ],
  [
    'imagery-scripts',
    'imagery-scripts',
    'relaxation',
    'practice',
    'Thực hành hình dung có hướng dẫn trong một bối cảnh dễ chịu do bạn lựa chọn.',
    [
      'Khung cảnh dễ chịu',
      'Hình ảnh, âm thanh, mùi và cảm giác',
      'Điều giúp cơ thể thả lỏng',
      'Trải nghiệm sau thực hành',
    ],
  ],
  [
    'imagery-meadows',
    'imagery-meadows',
    'relaxation',
    'practice',
    'Hình dung đồng cỏ và chú ý các giác quan theo kịch bản thư giãn trong tài liệu.',
    [
      'Hình ảnh đồng cỏ bạn hình dung',
      'Âm thanh và cảm giác trong khung cảnh',
      'Trải nghiệm khi trở lại hiện tại',
    ],
  ],
  [
    'rating-moods',
    'rating-moods',
    'monitoring',
    'maintenance',
    'Gọi tên cảm xúc và đánh giá cường độ để theo dõi thay đổi qua thời gian.',
    [
      'Ngày và thời điểm',
      'Các cảm xúc hiện tại',
      'Cường độ từng cảm xúc (0–100)',
      'Bối cảnh đi kèm',
    ],
  ],
  [
    'self-management-guide',
    'self-management-time-guide',
    'maintenance',
    'maintenance',
    'Duy trì kỹ năng sau trị liệu bằng thời gian tự rà soát có cấu trúc.',
    [
      'Cảm xúc hiện tại và trong tuần, kèm cường độ (0–100)',
      'Kỹ năng đã sử dụng và trở ngại khi thực hành',
      'Điều tích cực trong tuần và phần đóng góp của bạn',
      'Vấn đề hiện tại: cách nhìn khác và hành động có thể làm',
      'Vấn đề có thể xuất hiện trước lần tự quản tiếp theo và kỹ năng sẽ dùng',
    ],
  ],
]

export const HANDOUT_CATEGORIES = {
  orientation: 'Hiểu mô hình CBT',
  'session-prep': 'Chuẩn bị buổi trị liệu',
  cognitive: 'Nhận thức',
  behavioral: 'Hành vi và hoạt động',
  'problem-solving': 'Giải quyết vấn đề',
  relaxation: 'Thư giãn',
  monitoring: 'Theo dõi khí sắc',
  maintenance: 'Duy trì thay đổi',
}
export const HANDOUT_PHASES = {
  preparation: 'Đánh giá và chuẩn bị',
  practice: 'Thực hành kỹ năng',
  maintenance: 'Duy trì và tự quản',
}

// Vietnamese adaptations of the patient handouts in Appendix A of both manuals.
export const STATIC_HANDOUTS = definitions.map(
  ([id, referenceId, category, phase, description, labels]) => {
    const reference = CBT_REFERENCE_CATALOG.worksheets.find(
      (item) => item.id === `ws-${referenceId}`,
    )
    const therapist = CBT_REFERENCE_CATALOG.worksheets.find(
      (item) => item.id === `tw-${referenceId}`,
    )
    return Object.freeze({
      id,
      referenceId,
      title: reference.title,
      category,
      phase,
      description,
      version: 1,
      sources: ['provider-guide', 'therapist-guide'],
      source: `VA MIRECC · Provider Guide 2021, tr. ${reference.printedPage}; Therapist Guide 2008, tr. ${therapist.printedPage}`,
      fields: Object.freeze(
        labels.map((label, index) =>
          Object.freeze({ id: `field-${index + 1}`, label, type: 'textarea', required: true }),
        ),
      ),
    })
  },
)

function searchable(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
}

export function filterHandouts(items, { query = '', category = '', source = '', phase = '' } = {}) {
  return items.filter(
    (item) =>
      (!category || item.category === category) &&
      (!source || item.sources?.includes(source)) &&
      (!phase || item.phase === phase) &&
      searchable(`${item.title} ${item.description}`).includes(searchable(query.trim())),
  )
}
