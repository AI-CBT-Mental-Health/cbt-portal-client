// Bảng trích nguyên cấu trúc từ Provider Guide (Phụ lục A) và Therapist Guide
// tương ứng. Chỉ gồm bài có dạng bảng trong sách; mỗi ô nhập là một field phẳng
// có id riêng (`cells`), cột chỉ là tiêu đề hiển thị (`col-*`). Ô `null` là ô
// không nhập của sách (nhãn dòng, ô gộp...).
//
// Số trang in của sách KHÔNG xuất hiện ở tiêu đề/mô tả/nguồn: tham vấn viên
// làm việc với bài tập, không tra cứu số trang của bản in.
function buildHandout(definition) {
  const fields = []
  const addField = (id, label, type = 'textarea', extra = {}) => {
    const { required = true, ...rest } = extra
    fields.push({ id, label, type, required, ...rest })
    return id
  }
  const tables = definition.tables.map((table) => {
    const slug = table.id
    const rows = table.rows.map((row, rowIndex) => ({
      id: `${slug}-row-${rowIndex + 1}`,
      label: row.label || '',
      cells: row.cells.map((cell, cellIndex) => {
        if (cell == null) return null
        // Ô chữ in sẵn của sách — không phải ô nhập, không sinh field.
        if (typeof cell.text === 'string' && cell.text) return { text: cell.text }
        const fallbackLabel =
          table.title ||
          `${slug} — ${row.label || `Dòng ${rowIndex + 1}`} — ${table.columns[cellIndex]}`
        // Chuỗi trần = id field cố định của sách (`event1`, `mood1`…) — giữ
        // nguyên id để bài đã giao trước đây vẫn trỏ đúng ô.
        if (typeof cell === 'string' && cell) {
          return addField(cell, row.label || fallbackLabel)
        }
        const { id, label, type, placeholder, ...extra } = cell
        const fieldLabel = label || fallbackLabel
        const fieldType = type || 'textarea'
        // Sách in câu hỏi hướng dẫn ngay trong ô; giữ nguyên chữ đó làm
        // placeholder để người bệnh thấy mình đang trả lời câu gì ngay trên
        // bảng. Ô không có chữ in sẵn thì để trống cho sạch.
        const cellPlaceholder =
          placeholder ??
          (label && (fieldType === 'textarea' || fieldType === 'text') ? label : undefined)
        return addField(id || `${slug}-r${rowIndex + 1}c${cellIndex + 1}`, fieldLabel, fieldType, {
          ...(cellPlaceholder ? { placeholder: cellPlaceholder } : {}),
          ...extra,
        })
      }),
    }))
    return {
      id: slug,
      title: table.title || '',
      columns: table.columns.map((label, columnIndex) => ({
        id: `${slug}-col-${columnIndex + 1}`,
        label,
      })),
      rows,
    }
  })
  // Ô đứng ngoài bảng của sách (VD "Hành vi", "Vấn đề cụ thể", các dòng đánh
  // giá tâm trạng) vẫn là field nhập, render dưới bảng như mục bổ sung.
  for (const field of definition.extraFields || []) {
    addField(field.id, field.label, field.type || 'textarea', {
      ...(field.options ? { options: field.options } : {}),
      ...(field.min != null || field.max != null ? { min: field.min, max: field.max } : {}),
      ...(field.required === false ? { required: false } : {}),
    })
  }
  return Object.freeze({
    id: definition.id,
    title: definition.title,
    category: definition.category,
    phase: definition.phase,
    description: definition.description,
    duration: definition.duration || null,
    referenceId: definition.id,
    version: 1,
    scope: 'global',
    sources: ['provider-guide', 'therapist-guide'],
    source: 'VA MIRECC · Provider Guide 2021; Therapist Guide 2008',
    layout: Object.freeze({ type: 'table', tables: Object.freeze(tables) }),
    fields: Object.freeze(fields),
  })
}

const cell = (label, extra = {}) => ({ label, ...extra })
const emptyCells = (count) => Array.from({ length: count }, () => cell(''))

// Một dòng gợi ý dưới bảy tiêu đề cột.
const THOUGHT_RECORD_COLUMNS = [
  '(1) Tình huống',
  '(2) Suy nghĩ tự động',
  '(3) Cảm xúc & Tâm trạng',
  '(4) Bằng chứng ủng hộ suy nghĩ',
  '(5) Bằng chứng không ủng hộ suy nghĩ',
  '(6) Suy nghĩ thay thế',
  '(7) Đánh giá tâm trạng hiện tại',
]
const THOUGHT_RECORD_PROMPTS = [
  'Điều gì thực sự đã xảy ra? Ở đâu? Điều gì? Như thế nào? Khi nào?',
  'Những suy nghĩ nào đã đi qua đầu bạn? Bạn đã tin nó bao nhiêu phần trăm? (1–100)',
  'Bạn đã cảm thấy cảm xúc gì lúc đó? Hãy đánh giá cường độ của chúng (1–100).',
  'Điều gì đã xảy ra khiến bạn tin suy nghĩ đó là đúng?',
  'Điều gì đã xảy ra để chứng minh suy nghĩ đó không đúng?',
  'Có cách nào khác để nghĩ về tình huống này không?',
  'Đánh giá từ 0–100 (từ tệ nhất đến tốt nhất)',
]

// Ba cột câu hỏi, không có cột "câu trả lời".
const HELPFUL_QUESTIONS = [
  [
    'Câu hỏi tình huống',
    [
      'Điều gì đã xảy ra? Bạn đang làm gì?',
      'Ai đã ở đó?',
      'Bạn đang nói chuyện với ai?',
      'Điều này xảy ra khi nào?',
      'Đó là thời điểm nào trong ngày?',
      'Sự việc này xảy ra ở đâu?',
      'Bạn cảm thấy thế nào trước khi điều này xảy ra?',
      'Bạn cảm thấy thế nào khi nó đang xảy ra?',
      'Sau khi điều này xảy ra, bạn ở trong tâm trạng nào?',
    ],
  ],
  [
    'Câu hỏi về cảm xúc',
    [
      'Bạn đã cảm thấy thế nào trước khi điều đó xảy ra?',
      'Bạn cảm thấy thế nào khi nó đang xảy ra?',
      'Sau khi điều đó xảy ra, bạn ở trong tâm trạng nào?',
      'Bạn có thể đánh giá tâm trạng của mình trên thang 1–100 không?',
    ],
  ],
  [
    'Câu hỏi về suy nghĩ',
    [
      'Trước khi bắt đầu cảm thấy như vậy, điều gì đang diễn ra trong đầu bạn?',
      'Điều gì khiến bạn cảm thấy như vậy?',
      'Bạn có suy nghĩ nào khác không?',
      'Suy nghĩ nào làm bạn khó chịu nhất?',
      'Bạn có những hình ảnh nào đi kèm với những suy nghĩ này?',
      'Bạn sợ điều gì có thể xảy ra?',
      'Nếu điều này là đúng thì sao? Điều đó nói lên điều gì về bạn?',
      'Nếu điều đó là đúng, điều gì có thể xảy ra?',
      'Có những cách nào khác để chúng ta nghĩ về điều này?',
    ],
  ],
]

const MOOD_CHART_DAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
const MOOD_CHART_HOURS = [
  '6-7 AM',
  '7-8 AM',
  '8-9 AM',
  '9-10 AM',
  '10-11 AM',
  '11-12 Noon',
  '12-1 PM',
  '1-2 PM',
  '2-3 PM',
  '3-4 PM',
  '4-5 PM',
  '5-6 PM',
  '6-7 PM',
  '7-8 PM',
  '8-9 PM',
]

// Bốn khối sự kiện, mỗi khối chấm điểm 0–100.
const RATING_EVENT_COUNT = 4

// Danh sách tâm trạng in thành lưới 6 cột, 5 dòng.
// Đây là **chữ in sẵn** (không nhập) nên mỗi ô là `{ text }`.
const RATING_MOODS = [
  [
    'Tức giận (Angry)',
    'Lo âu (Anxious)',
    'Xấu hổ (Ashamed)',
    'Tự tin (Confident)',
    'Trầm cảm (Depressed)',
    'Ghê tởm (Disgusted)',
  ],
  [
    'Xấu hổ (Embarrassed)',
    'Cơn thịnh nộ (Enraged)',
    'Tuyệt vọng (Hopeless)',
    'Căng thẳng (Nervous)',
    'Hào hứng (Excited)',
    'Đau đớn (Hurt)',
  ],
  [
    'Hoảng loạn (Panicky)',
    'Giận dữ (Furious)',
    'Nhục nhã (Humiliated)',
    'Buồn (Sad)',
    'Sợ hãi (Frightened)',
    'Bực bội (Frustrated)',
  ],
  [
    'Có lỗi (Guilty)',
    'Vui (Happy)',
    'Hy vọng (Hopeful)',
    'Không an toàn (Insecure)',
    'Khó chịu (Irritated)',
    'Ghen tị (Jealous)',
  ],
  ['Giận dữ (Livid)', 'Điên (Mad)', 'Sợ hãi (Scared)', 'Căng thẳng (Tense)', 'Ấm áp (Warm)', null],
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

export const STATIC_HANDOUTS = [
  buildHandout({
    id: 'thought-record-7col',
    title: 'Bản ghi suy nghĩ 7 cột',
    category: 'cognitive',
    phase: 'practice',
    duration: '20–30 phút',
    description:
      'Tình huống, suy nghĩ tự động, cảm xúc, bằng chứng ủng hộ/không ủng hộ, suy nghĩ thay thế và đánh giá lại tâm trạng.',
    tables: [
      {
        id: 'thought-record',
        title: 'Bản ghi nhận suy nghĩ (Thought Record) — 7 cột',
        columns: THOUGHT_RECORD_COLUMNS,
        rows: [{ label: '', cells: THOUGHT_RECORD_PROMPTS.map((label) => cell(label)) }],
      },
    ],
  }),
  buildHandout({
    id: 'helpful-questions',
    title: 'Những câu hỏi hữu ích',
    category: 'cognitive',
    phase: 'practice',
    description:
      'Bảng ba cột câu hỏi tình huống, cảm xúc và suy nghĩ dùng khi hoàn thành bản ghi suy nghĩ.',
    tables: [
      {
        id: 'helpful-questions',
        title: 'Những câu hỏi hữu ích',
        columns: HELPFUL_QUESTIONS.map(([label]) => label),
        rows: [
          {
            label: '',
            cells: HELPFUL_QUESTIONS.map(([label, questions]) =>
              cell(label, {
                required: false,
                placeholder: questions.join(' • '),
              }),
            ),
          },
        ],
      },
    ],
  }),
  buildHandout({
    id: 'functional-assessment-abc',
    title: 'Đánh giá chức năng ABC',
    category: 'behavioral',
    phase: 'preparation',
    duration: '15–20 phút',
    description: 'Tiền nhân, hành vi, hậu quả ngắn hạn và hậu quả dài hạn.',
    tables: [
      {
        id: 'abc',
        title: 'Đánh giá chức năng ABC',
        columns: [
          'Tiền nhân (Điều gì đã xảy ra trước?)',
          'Hành vi (Bạn đã làm gì?)',
          'Hậu quả ngắn hạn (Kết quả 1 giây, 1 giờ sau hành vi?)',
          'Hậu quả dài hạn (Kết quả bền vững?)',
        ],
        rows: [{ label: '', cells: emptyCells(4) }],
      },
    ],
  }),
  buildHandout({
    id: 'mood-monitoring-activity-chart',
    title: 'Bảng theo dõi tâm trạng và hoạt động',
    category: 'behavioral',
    phase: 'practice',
    duration: '5 phút/khung giờ × 7 ngày',
    description:
      'Với mỗi khung giờ từ 6-7 AM đến 8-9 PM, ghi hoạt động và đánh giá Lo âu (A), Trầm cảm (D) 0–100 cho từng ngày.',
    tables: [
      {
        id: 'mood-chart',
        title: 'Bảng theo dõi tâm trạng và hoạt động — mỗi ô ghi Hoạt động, A:, D:',
        columns: ['Thời gian', ...MOOD_CHART_DAYS],
        rows: MOOD_CHART_HOURS.map((label) => ({ label, cells: [null, ...emptyCells(7)] })),
      },
    ],
  }),
  buildHandout({
    id: 'solved-problem-solving',
    title: 'SOLVED: Bài tập giải quyết vấn đề',
    category: 'problem-solving',
    phase: 'practice',
    duration: '30–45 phút',
    description:
      'Vấn đề cụ thể, liệt kê giải pháp kèm ưu/nhược điểm, các bước thực hiện theo thời gian và quyết định hiệu quả.',
    tables: [
      {
        id: 'solved-list',
        title: 'Mở Tâm Trí — Liệt Kê Các Giải Pháp Khả Thi',
        columns: ['Ưu điểm', 'Nhược điểm'],
        rows: [1, 2, 3, 4].map((n) => ({
          label: '',
          cells: [cell(`${n}. Ưu điểm`), cell(`${n}. Nhược điểm`)],
        })),
      },
      {
        id: 'solved-plan',
        title: 'Thực hiện Giải pháp — Các bước và Khung thời gian',
        columns: ['Bước', 'Nội dung', 'Thời gian'],
        rows: [1, 2, 3].map((n) => ({
          label: `${n}.`,
          cells: [null, cell(`Bước ${n} — Nội dung`), cell(`Bước ${n} — Thời gian`)],
        })),
      },
    ],
    extraFields: [
      { id: 'specific-problem', label: 'Vấn đề cụ thể' },
      {
        id: 'best-solution',
        label: 'Giải pháp tốt nhất (khoanh tròn lựa chọn của bạn)',
        required: false,
      },
      {
        id: 'solution-worked',
        label: 'Quyết định xem Giải pháp của bạn có hiệu quả không',
        type: 'select',
        options: ['CÓ', 'KHÔNG'],
      },
    ],
  }),
  buildHandout({
    id: 'pros-and-cons',
    title: 'Ưu và Nhược điểm',
    category: 'problem-solving',
    phase: 'practice',
    duration: '15–20 phút',
    description:
      'Tác động tích cực/tiêu cực khi thực hiện và không thực hiện hành vi, cùng hậu quả ngắn/dài hạn.',
    tables: [
      {
        id: 'pros-cons-impact',
        title: 'Ưu và Nhược điểm',
        columns: ['', 'Tác động tích cực', 'Tác động tiêu cực'],
        rows: [
          {
            label: 'Khi thực hiện hành vi',
            cells: [
              null,
              cell('Tác động tích cực của việc thực hiện hành vi'),
              cell('Tác động tiêu cực của việc thực hiện hành vi'),
            ],
          },
          {
            label: 'Khi không thực hiện hành vi',
            cells: [
              null,
              cell('Tác động tích cực của việc không thực hiện hành vi'),
              cell('Tác động tiêu cực của việc không thực hiện hành vi'),
            ],
          },
        ],
      },
      {
        id: 'pros-cons-consequences',
        title: 'Hậu quả',
        columns: ['', 'Hậu quả'],
        rows: [
          'Hậu quả tích cực ngắn hạn',
          'Hậu quả tích cực dài hạn',
          'Hậu quả tiêu cực ngắn hạn',
          'Hậu quả tiêu cực dài hạn',
        ].map((label) => ({ label, cells: [null, cell(label)] })),
      },
    ],
    extraFields: [{ id: 'behavior', label: 'Hành vi' }],
  }),
  buildHandout({
    id: 'rating-moods',
    title: 'Đánh giá tâm trạng (Rating Moods)',
    category: 'monitoring',
    phase: 'maintenance',
    duration: '10–15 phút',
    description:
      'Mô tả 4 sự kiện gần đây và đánh giá cường độ tâm trạng 0–100 cho từng sự kiện, kèm danh sách tâm trạng tham khảo.',
    tables: [
      {
        // Sách in 4 khối "1. Sự kiện … Tâm trạng 0-100" liền nhau; sự kiện nằm
        // ở cột chữ dài, điểm tâm trạng là ô số gọn cùng dòng.
        id: 'rating-events',
        title: 'Đánh giá tâm trạng',
        columns: ['Sự kiện', 'Tâm trạng (0–100)'],
        rows: Array.from({ length: RATING_EVENT_COUNT }, (_, index) => ({
          label: '',
          cells: [
            { id: `event${index + 1}`, label: `${index + 1}. Sự kiện`, required: index === 0 },
            {
              id: `mood${index + 1}`,
              label: `Tâm trạng sự kiện ${index + 1} (0–100)`,
              type: 'number',
              min: 0,
              max: 100,
              required: index === 0,
            },
          ],
        })),
      },
      {
        // Rồi một lưới 6 cột "Danh sách tâm trạng" — chữ in sẵn, không nhập.
        id: 'rating-moods',
        title: 'Danh sách tâm trạng',
        columns: ['', '', '', '', '', ''],
        rows: RATING_MOODS.map((moods) => ({
          label: '',
          cells: moods.map((mood) => (mood ? { text: mood } : null)),
        })),
      },
    ],
  }),
]

function searchable(value) {
  return value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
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
