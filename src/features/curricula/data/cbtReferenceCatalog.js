// Local authoring presets adapted from VA MIRECC manuals, not treatment records.
const moduleRows = [
  [
    'Giới thiệu CBT ngắn hạn',
    6,
    ['Hiểu mô hình nhận thức – hành vi', 'Đánh giá mức độ phù hợp với CBT ngắn hạn'],
    ['Giới thiệu CBT', 'Thống nhất cấu trúc trị liệu'],
    ['cbt-model'],
  ],
  [
    'Sử dụng giám sát',
    13,
    ['Hiểu vai trò giám sát trong thực hành CBT'],
    ['Chuẩn bị ca cho giám sát', 'Trao đổi phản hồi chuyên môn'],
    [],
  ],
  [
    'Kỹ năng trị liệu trong CBT ngắn hạn',
    17,
    ['Xây dựng quan hệ trị liệu hợp tác'],
    ['Lắng nghe và làm rõ', 'Diễn đạt lại và tóm tắt'],
    [],
  ],
  [
    'Khái niệm hóa ca và lập kế hoạch điều trị',
    23,
    ['Xác định vấn đề và yếu tố duy trì', 'Lập kế hoạch điều trị cùng thân chủ'],
    ['Thu thập thông tin', 'Phân tích chức năng ABC', 'Thống nhất kế hoạch'],
    ['functional-assessment-abc'],
  ],
  [
    'Cân nhắc văn hóa trong trị liệu',
    32,
    ['Nhận diện yếu tố văn hóa liên quan đến trị liệu'],
    ['Khám phá bối cảnh văn hóa', 'Điều chỉnh cách tiếp cận'],
    [],
  ],
  [
    'Sử dụng công nghệ trong trị liệu từ xa',
    44,
    ['Cân nhắc cách triển khai CBT từ xa'],
    ['Chuẩn bị phương tiện và không gian', 'Thống nhất cách làm việc từ xa'],
    [],
  ],
  [
    'Định hướng thân chủ về CBT ngắn hạn',
    52,
    ['Giải thích mô hình CBT', 'Thống nhất kỳ vọng điều trị'],
    ['Giới thiệu liên hệ suy nghĩ – cảm xúc – hành vi', 'Thảo luận vai trò của thân chủ'],
    ['cbt-model'],
  ],
  [
    'Đặt mục tiêu',
    57,
    ['Xác định mục tiêu cụ thể và có thể theo dõi'],
    ['Liệt kê vấn đề ưu tiên', 'Thống nhất mục tiêu và dấu hiệu tiến triển'],
    [],
  ],
  [
    'Thiết lập chương trình buổi trị liệu',
    62,
    ['Ưu tiên nội dung và quản lý thời gian buổi'],
    [
      'Kiểm tra khí sắc',
      'Kết nối với buổi trước',
      'Thống nhất nội dung ưu tiên',
      'Rà soát bài tập',
    ],
    ['bridging-sessions'],
  ],
  [
    'Bài tập giữa các buổi',
    66,
    ['Thiết kế bài tập gắn với mục tiêu buổi', 'Nhận diện trở ngại khi thực hành'],
    ['Giải thích lý do giao bài', 'Thống nhất nhiệm vụ', 'Rà soát và xử lý trở ngại'],
    [],
  ],
  [
    'Nhận diện suy nghĩ không hữu ích',
    71,
    ['Nhận diện suy nghĩ tự động', 'Phân biệt tình huống, suy nghĩ và cảm xúc'],
    [
      'Khám phá một sự kiện cụ thể',
      'Ghi suy nghĩ và cảm xúc',
      'Xác định suy nghĩ gây khó chịu nhất',
    ],
    ['thought-record-3col', 'unhelpful-thinking-styles', 'helpful-questions'],
  ],
  [
    'Thách thức suy nghĩ không hữu ích',
    84,
    ['Xem xét bằng chứng và cách nhìn thay thế', 'Thực hành bản ghi suy nghĩ 7 cột'],
    [
      'Rà soát suy nghĩ tự động',
      'Xem xét bằng chứng',
      'Xây dựng suy nghĩ thay thế',
      'Đánh giá lại cảm xúc',
    ],
    ['thought-record-7col'],
  ],
  [
    'Hoạt hóa hành vi',
    91,
    ['Hiểu liên hệ khí sắc và hoạt động', 'Lập kế hoạch hoạt động có ý nghĩa'],
    ['Theo dõi khí sắc và hoạt động', 'Chọn hoạt động', 'Lập kế hoạch và xử lý trở ngại'],
    ['activities-checklist', 'mood-and-behavior', 'mood-monitoring-activity-chart'],
  ],
  [
    'Phơi nhiễm trong CBT ngắn hạn',
    100,
    ['Hiểu vai trò né tránh trong duy trì sợ hãi', 'Lập kế hoạch phơi nhiễm theo mức độ'],
    [
      'Giải thích nguyên lý phơi nhiễm',
      'Xây dựng thang tình huống sợ hãi',
      'Thực hành và rà soát trải nghiệm',
    ],
    [],
  ],
  [
    'Giải quyết vấn đề',
    112,
    ['Xác định vấn đề cụ thể', 'Lựa chọn và thử giải pháp khả thi'],
    [
      'Xác định vấn đề',
      'Liệt kê giải pháp',
      'Cân nhắc lợi và hại',
      'Thực hiện và đánh giá giải pháp',
    ],
    ['solved-problem-solving', 'pros-and-cons'],
  ],
  [
    'Thư giãn',
    119,
    ['Học thư giãn cơ tiến triển và thở sâu', 'Thực hành hình dung có hướng dẫn'],
    ['Thư giãn cơ tiến triển', 'Thở sâu', 'Hình dung có hướng dẫn'],
    ['tensing-instructions', 'deep-breathing', 'imagery-scripts', 'imagery-meadows'],
  ],
  [
    'Điều chỉnh CBT cho nhóm lâm sàng đặc biệt',
    129,
    ['Nhận diện nhu cầu điều chỉnh và mức chăm sóc phù hợp'],
    ['Đánh giá nhu cầu riêng', 'Điều chỉnh kế hoạch và cân nhắc chuyển tuyến'],
    [],
  ],
  [
    'Kết thúc điều trị và duy trì thay đổi',
    134,
    ['Rà soát tiến triển', 'Lập kế hoạch duy trì và phòng ngừa tái phát'],
    ['Ôn lại kỹ năng', 'Nhận diện dấu hiệu khó khăn quay lại', 'Lập kế hoạch tự quản'],
    ['self-management-time-guide', 'rating-moods'],
  ],
]

const worksheetRows = [
  ['cbt-model', 'Mô hình nhận thức – hành vi', 142, 92],
  ['bridging-sessions', 'Kết nối giữa các buổi', 143, 93],
  ['unhelpful-thinking-styles', 'Các kiểu suy nghĩ không hữu ích', 144, 94],
  ['thought-record-7col', 'Bản ghi suy nghĩ 7 cột', 145, 95],
  ['helpful-questions', 'Các câu hỏi hữu ích', 146, 96],
  ['thought-record-3col', 'Bản ghi suy nghĩ 3 cột (bản điều chỉnh)', 147, 97],
  ['functional-assessment-abc', 'Đánh giá chức năng ABC', 148, 98],
  ['mood-and-behavior', 'Khí sắc và hành vi', 149, 99],
  ['activities-checklist', 'Danh sách hoạt động', 150, 100],
  ['mood-monitoring-activity-chart', 'Theo dõi khí sắc và hoạt động', 151, 101],
  ['solved-problem-solving', 'SOLVED: Giải quyết vấn đề', 152, 102],
  ['pros-and-cons', 'Lợi và hại', 153, 103],
  ['tensing-instructions', 'Hướng dẫn gồng cơ', 154, 105],
  ['deep-breathing', 'Thở sâu', 155, 106],
  ['imagery-scripts', 'Kịch bản hình dung có hướng dẫn', 156, 107],
  ['imagery-meadows', 'Hình dung đồng cỏ', 157, 108],
  ['rating-moods', 'Đánh giá khí sắc', 158, 109],
  ['self-management-time-guide', 'Hướng dẫn tự quản', 159, 110],
]

const providerModules = moduleRows.map(([title, page, objectives, agenda, worksheets], index) => ({
  id: `provider-m${String(index + 1).padStart(2, '0')}`,
  sourceId: 'provider-guide',
  number: index + 1,
  title,
  printedPage: page,
  pdfPage: page,
  objectives,
  agenda,
  worksheetIds: worksheets.map((id) => `ws-${id}`),
}))

const therapistRows = [
  [1, 6, 7],
  [2, 10, 11],
  [3, 13, 14],
  [4, 18, 19],
  [7, 28, 27],
  [8, 32, 31],
  [9, 36, 35],
  [10, 40, 39],
  [11, 44, 43],
  [12, 54, 53],
  [13, 60, 59],
  [15, 66, 65],
  [16, 73, 72],
  [18, 82, 81],
]
const therapistModules = therapistRows.map(([providerNumber, printedPage, pdfPage], index) => {
  const original = providerModules[providerNumber - 1]
  return {
    ...original,
    id: `therapist-m${String(index + 1).padStart(2, '0')}`,
    sourceId: 'therapist-guide',
    number: index + 1,
    printedPage,
    pdfPage,
    title: index === 2 ? 'Các yếu tố không đặc hiệu trong tâm lý trị liệu' : original.title,
    worksheetIds: original.worksheetIds.map((id) => id.replace('ws-', 'tw-')),
  }
})

const firstSession = [
  'Thiết lập quan hệ trị liệu',
  'Xác định vấn đề chính',
  'Giới thiệu CBT và mô hình nhận thức – hành vi',
  'Mô tả vấn đề trong mô hình CBT',
  'Thống nhất mục tiêu',
  'Nhận phản hồi từ thân chủ',
]
const cognitiveSessions = [
  [
    'Bản ghi suy nghĩ 3 cột',
    11,
    [
      'Giới thiệu bản ghi suy nghĩ 3 cột và suy nghĩ gây khó chịu nhất',
      'Thực hành với sự kiện trong tuần qua',
    ],
  ],
  [
    'Nhận diện kiểu suy nghĩ không hữu ích',
    12,
    [
      'Thảo luận tiến triển và kết thúc điều trị',
      'Giới thiệu kiểu suy nghĩ không hữu ích',
      'Hoàn thành bản ghi 3 cột và xác định suy nghĩ gây khó chịu nhất',
      'Giới thiệu thách thức suy nghĩ',
    ],
  ],
  [
    'Thách thức suy nghĩ và bản ghi 7 cột',
    12,
    ['Giới thiệu thách thức suy nghĩ và bản ghi 7 cột', 'Hoàn thành bản ghi 7 cột trong buổi'],
  ],
  [
    'Thực hành bản ghi suy nghĩ 7 cột',
    12,
    ['Thân chủ thực hành bản ghi 7 cột và trình bày từng bước'],
  ],
  [
    'Kết thúc và duy trì thay đổi',
    18,
    [
      'Rà soát tiến triển điều trị',
      'Lập kế hoạch phòng ngừa tái phát',
      'Giới thiệu và lên lịch tự quản',
    ],
  ],
]

function makeProgram(kind) {
  const depression = kind === 'depression'
  const id = `brief-cbt-${kind}`
  const earlySessions = depression
    ? [
        [
          'Giới thiệu hoạt hóa hành vi',
          13,
          ['Giới thiệu hoạt hóa hành vi', 'Khám phá hoạt động có thể cải thiện khí sắc'],
        ],
        [
          'Lập kế hoạch hoạt động',
          13,
          [
            'Rà soát theo dõi khí sắc và hoạt động',
            'Lập kế hoạch hoạt động',
            'Xử lý trở ngại khi hoàn thành hoạt động',
          ],
        ],
      ]
    : [
        ['Thư giãn cơ tiến triển', 16, ['Giới thiệu và thực hành thư giãn cơ tiến triển']],
        [
          'Thư giãn và hình dung có hướng dẫn',
          16,
          ['Rà soát thư giãn cơ tiến triển', 'Giới thiệu và thực hành hình dung có hướng dẫn'],
        ],
      ]
  const rows = [
    ['Thiết lập quan hệ và đặt mục tiêu', 7, firstSession],
    ...earlySessions,
    ...cognitiveSessions,
  ]
  const homework = depression
    ? [
        'Theo dõi khí sắc và hoạt động',
        'Một bài tập hoạt hóa hành vi',
        'Một hoạt động và một bản ghi suy nghĩ 3 cột',
        'Một hoạt động và một bản ghi suy nghĩ 3 cột',
        'Một hoạt động và một bản ghi suy nghĩ 3 cột',
        'Một hoạt động và một bản ghi suy nghĩ 7 cột',
        'Buổi tự quản',
      ]
    : [
        'Lên lịch hai lần thực hành thư giãn cơ trong tuần',
        'Một lần thư giãn cơ và một bài hình dung',
        'Một kỹ thuật thư giãn và một bản ghi suy nghĩ 3 cột',
        'Hai kỹ thuật thư giãn và một bản ghi suy nghĩ 3 cột',
        'Hai kỹ thuật thư giãn và một bản ghi suy nghĩ 3 cột',
        'Hai kỹ thuật thư giãn và một bản ghi suy nghĩ 7 cột',
        'Buổi tự quản',
      ]
  return {
    id,
    title: `Brief CBT — ${depression ? 'Trầm cảm' : 'Lo âu'}`,
    sourceId: 'provider-guide',
    sourceRef: `VA MIRECC 2021 — Phụ lục B, mẫu ${depression ? '1' : '2'}`,
    summary: depression
      ? 'Mẫu 8 buổi: hoạt hóa hành vi, nhận diện và thách thức suy nghĩ, duy trì thay đổi.'
      : 'Mẫu 8 buổi: thư giãn, nhận diện và thách thức suy nghĩ, duy trì thay đổi.',
    sessionCount: 8,
    sessionDurationMin: null,
    modules: [...new Set(rows.map(([, number]) => `provider-m${String(number).padStart(2, '0')}`))],
    sessions: rows.map(([title, moduleNumber, objectives], index) => ({
      number: index + 1,
      referenceId: `${id}-s${index + 1}`,
      title: `Buổi ${index + 1} — ${title}`,
      moduleIds:
        index === 0
          ? ['provider-m04', 'provider-m05', 'provider-m06', 'provider-m07', 'provider-m08']
          : [`provider-m${String(moduleNumber).padStart(2, '0')}`],
      objectives: [...objectives],
      agenda:
        index === 0
          ? [...firstSession]
          : [
              'Kiểm tra khí sắc',
              'Rà soát bài tập và thực hành buổi trước',
              ...objectives,
              `Bài tập: ${homework[index - 1]}`,
              ...(index === 7 ? [] : ['Nhận phản hồi từ thân chủ']),
            ],
    })),
  }
}

function freezeDeep(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freezeDeep)
    Object.freeze(value)
  }
  return value
}

export const CBT_REFERENCE_CATALOG = freezeDeep({
  version: '1.0.0',
  sources: [
    {
      id: 'provider-guide',
      title: 'Hướng dẫn CBT ngắn hạn dành cho chuyên gia',
      version: 'VA MIRECC 2021',
      printedPageCount: 164,
      pdfPageCount: 164,
      fileName: 'A_PROVIDER’S_GUIDE_TO_BRIEF_COGNITIVE_BEHAVIORAL_THERAPY.pdf',
    },
    {
      id: 'therapist-guide',
      title: 'Hướng dẫn CBT ngắn hạn dành cho tham vấn viên',
      version: 'VA MIRECC 2008',
      printedPageCount: 117,
      pdfPageCount: 111,
      fileName: 'A_THERAPIST_GUIDE_TO_BRIEF_COGNITIVE_BEHAVIORAL_THERAPY.pdf',
    },
  ],
  modules: [...providerModules, ...therapistModules],
  programs: [makeProgram('depression'), makeProgram('anxiety')],
  worksheets: worksheetRows.flatMap(([id, title, providerPage, therapistPage]) => [
    {
      id: `ws-${id}`,
      title,
      sourceId: 'provider-guide',
      printedPage: providerPage,
      pdfPage: providerPage,
    },
    {
      id: `tw-${id}`,
      title,
      sourceId: 'therapist-guide',
      printedPage: therapistPage,
      pdfPage: therapistPage - 4,
    },
  ]),
})

export const CBT_CURRICULUM_TEMPLATES = freezeDeep(
  CBT_REFERENCE_CATALOG.programs.map((program) => ({
    ...program,
    id: `local-${program.id}`,
    scope: 'global',
    isLocalTemplate: true,
    targetSpecialty: [program.id === 'brief-cbt-anxiety' ? 'anxiety' : 'depression'],
    source: JSON.stringify({
      programId: program.id,
      sourceId: program.sourceId,
      citation: program.sourceRef,
    }),
    sessions: program.sessions.map((session) => ({ ...session, materials: [], lessonPlan: '' })),
  })),
)
