import { CBT_REFERENCE_CATALOG } from '@/features/curricula/data/cbtReferenceCatalog'

const TABLE_WORKSHEETS = [
  {
    id: 'thought-record-7col',
    title: 'Bản ghi suy nghĩ 7 cột',
    category: 'cognitive',
    phase: 'practice',
    description: 'Ghi lại tình huống, suy nghĩ, cảm xúc, bằng chứng và cách nhìn cân bằng hơn.',
    columns: [
      'Tình huống',
      'Suy nghĩ tự động và mức độ tin tưởng',
      'Cảm xúc và cường độ ban đầu',
      'Bằng chứng ủng hộ suy nghĩ',
      'Bằng chứng không ủng hộ suy nghĩ',
      'Suy nghĩ thay thế cân bằng hơn',
      'Đánh giá lại khí sắc',
    ],
  },
  {
    id: 'helpful-questions',
    title: 'Các câu hỏi hữu ích',
    category: 'cognitive',
    phase: 'practice',
    description: 'Dùng các câu hỏi trong tài liệu để xem xét tình huống và suy nghĩ gây khó chịu.',
    columns: ['Câu hỏi hữu ích', 'Ghi chép câu trả lời'],
    rows: [
      'Chuyện gì xảy ra, với ai, ở đâu và lúc nào?',
      'Bạn cảm thấy thế nào trước, trong và sau tình huống?',
      'Điều gì đi qua tâm trí? Suy nghĩ nào gây khó chịu nhất?',
      'Nếu điều đó đúng thì có ý nghĩa gì? Có cách nhìn nào khác?',
    ],
  },
  {
    id: 'functional-assessment-abc',
    title: 'Đánh giá chức năng ABC',
    category: 'behavioral',
    phase: 'preparation',
    description: 'Ghi tiền đề, hành vi và hệ quả trước mắt hoặc kéo dài.',
    columns: ['Tiền đề', 'Hành vi', 'Hệ quả ngay sau đó', 'Hệ quả kéo dài'],
  },
  {
    id: 'mood-monitoring-activity-chart',
    title: 'Theo dõi khí sắc và hoạt động',
    category: 'behavioral',
    phase: 'practice',
    description: 'Theo dõi hoạt động, lo âu và trầm buồn theo ngày và khoảng thời gian.',
    columns: ['Ngày / khoảng thời gian', 'Hoạt động', 'Lo âu (0–100)', 'Trầm buồn (0–100)'],
    rows: Array.from({ length: 7 }, (_, index) => `Ngày ${index + 1}`),
  },
  {
    id: 'solved-problem-solving',
    title: 'SOLVED: Bài tập giải quyết vấn đề',
    category: 'problem-solving',
    phase: 'practice',
    description: 'Thực hiện các bước SOLVED trên một vấn đề cụ thể.',
    columns: ['Bước SOLVED', 'Ghi chép'],
    rows: [
      'S — Chọn vấn đề',
      'O — Liệt kê giải pháp',
      'L — Xem xét lợi và hại',
      'V — Chọn giải pháp',
      'E — Thực hiện kế hoạch',
      'D — Đánh giá kết quả',
    ],
  },
  {
    id: 'pros-and-cons',
    title: 'Ưu và Nhược điểm',
    category: 'problem-solving',
    phase: 'practice',
    description: 'So sánh lợi ích và bất lợi của các phương án trước khi quyết định.',
    columns: ['Phương án', 'Ưu điểm', 'Nhược điểm'],
    rows: ['Phương án 1', 'Phương án 2'],
  },
  {
    id: 'rating-moods',
    title: 'Đánh giá khí sắc',
    category: 'monitoring',
    phase: 'maintenance',
    description: 'Gọi tên cảm xúc và ghi cường độ, bối cảnh theo thời gian.',
    columns: ['Ngày / thời điểm', 'Cảm xúc', 'Cường độ (0–100)', 'Bối cảnh'],
  },
]

export const HANDOUT_CATEGORIES = {
  cognitive: 'Nhận thức',
  behavioral: 'Hành vi và hoạt động',
  'problem-solving': 'Giải quyết vấn đề',
  monitoring: 'Theo dõi khí sắc',
}
export const HANDOUT_PHASES = {
  preparation: 'Đánh giá và chuẩn bị',
  practice: 'Thực hành kỹ năng',
  maintenance: 'Duy trì và tự quản',
}

export const STATIC_HANDOUTS = TABLE_WORKSHEETS.map((definition) => {
  const reference = CBT_REFERENCE_CATALOG.worksheets.find(
    (item) => item.id === `ws-${definition.id}`,
  )
  const therapist = CBT_REFERENCE_CATALOG.worksheets.find(
    (item) => item.id === `tw-${definition.id}`,
  )
  const fields = definition.columns.map((label, index) => ({
    id: `field-${index + 1}`,
    label,
    type: 'textarea',
    required: true,
  }))
  return Object.freeze({
    ...definition,
    id: definition.id,
    referenceId: definition.id,
    version: 1,
    scope: 'global',
    sources: ['provider-guide', 'therapist-guide'],
    source: `VA MIRECC · Provider Guide 2021, tr. ${reference.printedPage}; Therapist Guide 2008, tr. ${therapist.printedPage}`,
    layout: Object.freeze({
      type: 'table',
      columns: Object.freeze(
        definition.columns.map((label, index) => ({ id: fields[index].id, label })),
      ),
      rows: Object.freeze(
        (definition.rows || []).map((label, index) => ({ id: `row-${index + 1}`, label })),
      ),
    }),
    fields: Object.freeze(fields),
  })
})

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
