export const sampleCurriculum = {
  id: '__example__',
  title: 'Mẫu minh họa — Làm quen với CBT',
  subtitle: 'Hướng dẫn soạn chương trình và từng buổi điều trị',
  summary:
    'Chương trình minh họa cách xây dựng lộ trình: xác định mục tiêu, thiết kế hoạt động, giao thực hành và tổng kết. Therapist cần điều chỉnh theo đánh giá và nhu cầu của thân chủ trước khi sử dụng.',
  level: 'Cơ bản',
  durationLabel: '3 buổi · 3 tuần',
  sessionCount: 3,
  sessionDurationMin: 50,
  scheduleNote:
    'Một buổi mỗi tuần, 50 phút mỗi buổi. Thực hành ngắn giữa các buổi theo thống nhất với therapist.',
  outcomes: [
    'Nhận diện mối liên hệ giữa tình huống, suy nghĩ, cảm xúc và hành vi',
    'Tập ghi nhận một tình huống bằng nhật ký suy nghĩ',
    'Xây dựng kế hoạch thực hành phù hợp',
  ],
  recommendations:
    'Trao đổi mục tiêu với thân chủ trước khi bắt đầu. Chuẩn bị sổ ghi chép, thống nhất nhịp thực hành và rà soát mức độ phù hợp sau mỗi buổi.',
  testimonials: '',
  facilitatorName: 'Therapist phụ trách (thay bằng tên của bạn)',
  facilitatorBio: 'Điền chuyên môn, cách tiếp cận và kinh nghiệm phù hợp của người phụ trách.',
  minSeverity: 'mild',
  maxSeverity: 'moderate',
  targetSpecialty: ['CBT'],
  sessions: [
    {
      number: 1,
      title: 'Làm quen và thống nhất mục tiêu',
      durationMin: 50,
      objectives: ['Thống nhất mục tiêu và cách phối hợp', 'Làm quen mô hình CBT'],
      agenda: [
        { item: 'Kiểm tra trạng thái và nhu cầu', minutes: 10 },
        { item: 'Giới thiệu mô hình CBT qua một tình huống', minutes: 25 },
        { item: 'Thống nhất bài thực hành và phản hồi', minutes: 15 },
      ],
      lessonPlan:
        '<p>Hỏi thân chủ mong muốn thay đổi điều gì. Cùng chọn một tình huống gần đây và phân biệt suy nghĩ, cảm xúc, hành vi. Kết thúc bằng việc thống nhất một bài ghi nhận ngắn.</p>',
      materials: [],
    },
    {
      number: 2,
      title: 'Thực hành nhật ký suy nghĩ',
      durationMin: 50,
      objectives: ['Nhận diện suy nghĩ tự động', 'Thực hành nhật ký ba cột'],
      agenda: [
        { item: 'Rà soát thực hành tuần trước', minutes: 10 },
        { item: 'Cùng hoàn thành một nhật ký', minutes: 30 },
        { item: 'Điều chỉnh kế hoạch thực hành', minutes: 10 },
      ],
      lessonPlan:
        '<p>Cùng xem một tình huống đã ghi nhận. Hướng dẫn ghi tình huống, suy nghĩ và cảm xúc bằng ngôn ngữ của thân chủ. Thống nhất tần suất thực hành khả thi.</p>',
      materials: [],
    },
    {
      number: 3,
      title: 'Tổng kết và kế hoạch tiếp theo',
      durationMin: 50,
      objectives: ['Nhìn lại tiến triển và khó khăn', 'Lập kế hoạch duy trì thực hành'],
      agenda: [
        { item: 'Nhìn lại mục tiêu ban đầu', minutes: 15 },
        { item: 'Thực hành xử lý tình huống mới', minutes: 20 },
        { item: 'Thống nhất các bước tiếp theo', minutes: 15 },
      ],
      lessonPlan:
        '<p>So sánh trải nghiệm hiện tại với mục tiêu ban đầu. Nhận diện điều hữu ích, khó khăn còn lại và thống nhất cách tiếp tục hỗ trợ.</p>',
      materials: [],
    },
  ],
}
