/**
 * @file quizSchema — Zod schemas cho 14 dạng câu hỏi.
 *
 * Pure schema definitions, không import React.
 * Tất cả schemas extend baseQuestionSchema để có id/type/prompt/points/explanation/media/theme.
 *
 * 14 dạng:
 * 1. mcq — single choice
 * 2. multi — multi-select
 * 3. truefalse — true/false
 * 4. matching — pair matching
 * 5. fillblank — fill in the blank
 * 6. ordering — drag to order
 * 7. wordbank — word bank fill
 * 8. flashcard — two-sided card
 * 9. hotspot — click on image region
 * 10. likert — scale rating
 * 11. audio — audio prompt
 * 12. video — video prompt
 * 13. memory — memory game matching
 * 14. wheel — spin-the-wheel picker
 */

import { z } from 'zod'

export const QUIZ_TYPES = [
  'mcq',
  'multi',
  'truefalse',
  'matching',
  'fillblank',
  'ordering',
  'wordbank',
  'flashcard',
  'hotspot',
  'likert',
  'audio',
  'video',
  'memory',
  'wheel',
]

const baseQuestion = z.object({
  id: z.string().min(1),
  type: z.enum(QUIZ_TYPES),
  prompt: z.string().min(1, 'Câu hỏi không được để trống'),
  points: z.number().min(0).default(1),
  explanation: z.string().optional(),
  media: z
    .object({
      image: z.string().url().or(z.string().startsWith('/')).optional(),
      audio: z.string().url().or(z.string().startsWith('/')).optional(),
      video: z.string().url().or(z.string().startsWith('/')).optional(),
    })
    .optional(),
  theme: z
    .object({
      primary: z.string().optional(),
      accent: z.string().optional(),
    })
    .optional(),
})

/* 1. MCQ — single choice (1 correct) */
export const mcqQuestionSchema = baseQuestion.extend({
  type: z.literal('mcq'),
  options: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().min(1),
        image: z.string().optional(),
      }),
    )
    .min(2)
    .max(6),
  correctOptionId: z.string(),
})

/* 2. Multi — multi-select (1+ correct) */
export const multiQuestionSchema = baseQuestion.extend({
  type: z.literal('multi'),
  options: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().min(1),
        image: z.string().optional(),
      }),
    )
    .min(2)
    .max(8),
  correctOptionIds: z.array(z.string()).min(1),
})

/* 3. TrueFalse */
export const trueFalseQuestionSchema = baseQuestion.extend({
  type: z.literal('truefalse'),
  correct: z.boolean(),
  trueLabel: z.string().default('Đúng'),
  falseLabel: z.string().default('Sai'),
})

/* 4. Matching — left/right pairs */
export const matchingQuestionSchema = baseQuestion.extend({
  type: z.literal('matching'),
  pairs: z
    .array(
      z.object({
        id: z.string(),
        left: z.string().min(1),
        right: z.string().min(1),
      }),
    )
    .min(2)
    .max(8),
  shuffleRight: z.boolean().default(true),
})

/* 5. Fill in the blank */
export const fillBlankQuestionSchema = baseQuestion.extend({
  type: z.literal('fillblank'),
  text: z.string().min(1), // contains ___ placeholders
  blanks: z
    .array(
      z.object({
        id: z.string(),
        correctAnswers: z.array(z.string()).min(1), // accepted variants
        caseSensitive: z.boolean().default(false),
      }),
    )
    .min(1),
})

/* 6. Ordering — drag to order */
export const orderingQuestionSchema = baseQuestion.extend({
  type: z.literal('ordering'),
  items: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().min(1),
      }),
    )
    .min(2)
    .max(10),
  correctOrder: z.array(z.string()).min(2),
})

/* 7. Word bank — pick from pool to fill */
export const wordBankQuestionSchema = baseQuestion.extend({
  type: z.literal('wordbank'),
  text: z.string().min(1), // contains ___ placeholders
  wordPool: z.array(z.string()).min(2),
  correctSequence: z.array(z.string()).min(1),
})

/* 8. Flashcard — two-sided */
export const flashcardQuestionSchema = baseQuestion.extend({
  type: z.literal('flashcard'),
  front: z.string().min(1),
  back: z.string().min(1),
  // No "correct" — flashcard is self-assessed. Optional remember/rate.
})

/* 9. Hotspot — click on image region */
export const hotspotQuestionSchema = baseQuestion.extend({
  type: z.literal('hotspot'),
  image: z.string(), // required for hotspot
  hotspots: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        x: z.number().min(0).max(100), // percent
        y: z.number().min(0).max(100),
        w: z.number().min(0).max(100),
        h: z.number().min(0).max(100),
      }),
    )
    .min(1),
  correctHotspotIds: z.array(z.string()).min(1),
})

/* 10. Likert — rating scale */
export const likertQuestionSchema = baseQuestion.extend({
  type: z.literal('likert'),
  scale: z.array(z.string()).min(2).max(7), // labels
  // Likert is self-reported, no single "correct" answer.
  // We can define ranges if needed for scoring.
})

/* 11. Audio prompt */
export const audioQuestionSchema = baseQuestion.extend({
  type: z.literal('audio'),
  audio: z.string(), // required
  transcript: z.string().optional(),
  // Reuses any other type for answer (mcq, multi, etc.)
  answerType: z.enum(['mcq', 'multi', 'truefalse', 'fillblank']),
  answer: z.any(), // same shape as the embedded type
})

/* 12. Video prompt */
export const videoQuestionSchema = baseQuestion.extend({
  type: z.literal('video'),
  video: z.string(), // required
  pauseAtSec: z.number().optional(), // auto-pause timestamp
  answerType: z.enum(['mcq', 'multi', 'truefalse', 'fillblank']),
  answer: z.any(),
})

/* 13. Memory — memory game pairs */
export const memoryQuestionSchema = baseQuestion.extend({
  type: z.literal('memory'),
  pairs: z
    .array(
      z.object({
        id: z.string(),
        face1: z.string().min(1),
        face2: z.string().min(1),
        image: z.string().optional(),
      }),
    )
    .min(2)
    .max(8),
  gridSize: z.enum(['2x2', '2x3', '3x4', '4x4']).default('2x3'),
})

/* 14. Wheel — spin-the-wheel picker */
export const wheelQuestionSchema = baseQuestion.extend({
  type: z.literal('wheel'),
  segments: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().min(1),
        color: z.string().default('#dc8cdb'),
        weight: z.number().min(0).default(1),
      }),
    )
    .min(2)
    .max(12),
  // Wheel is random picker — no correct answer.
})

/* Union schema */
export const questionSchema = z.discriminatedUnion('type', [
  mcqQuestionSchema,
  multiQuestionSchema,
  trueFalseQuestionSchema,
  matchingQuestionSchema,
  fillBlankQuestionSchema,
  orderingQuestionSchema,
  wordBankQuestionSchema,
  flashcardQuestionSchema,
  hotspotQuestionSchema,
  likertQuestionSchema,
  audioQuestionSchema,
  videoQuestionSchema,
  memoryQuestionSchema,
  wheelQuestionSchema,
])

export const quizSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string().optional(),
  passingScore: z.number().min(0).max(100).default(70),
  timeLimitSec: z.number().optional(),
  shuffleQuestions: z.boolean().default(false),
  showFeedback: z.enum(['immediate', 'after-submit', 'never']).default('after-submit'),
  questions: z.array(questionSchema).min(1),
})

/* Helpers */
export function emptyQuestion(type, index) {
  const id = `q-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`
  switch (type) {
    case 'mcq':
      return {
        id,
        type: 'mcq',
        prompt: '',
        points: 1,
        options: [
          { id: `${id}-o1`, text: '' },
          { id: `${id}-o2`, text: '' },
        ],
        correctOptionId: `${id}-o1`,
      }
    case 'multi':
      return {
        id,
        type: 'multi',
        prompt: '',
        points: 1,
        options: [
          { id: `${id}-o1`, text: '' },
          { id: `${id}-o2`, text: '' },
        ],
        correctOptionIds: [`${id}-o1`],
      }
    case 'truefalse':
      return { id, type: 'truefalse', prompt: '', points: 1, correct: true }
    case 'matching':
      return {
        id,
        type: 'matching',
        prompt: '',
        points: 1,
        pairs: [
          { id: `${id}-p1`, left: '', right: '' },
          { id: `${id}-p2`, left: '', right: '' },
        ],
        shuffleRight: true,
      }
    case 'fillblank':
      return {
        id,
        type: 'fillblank',
        prompt: '',
        points: 1,
        text: '',
        blanks: [{ id: `${id}-b1`, correctAnswers: [''], caseSensitive: false }],
      }
    case 'ordering':
      return {
        id,
        type: 'ordering',
        prompt: '',
        points: 1,
        items: [
          { id: `${id}-i1`, text: '' },
          { id: `${id}-i2`, text: '' },
        ],
        correctOrder: [`${id}-i1`, `${id}-i2`],
      }
    case 'wordbank':
      return {
        id,
        type: 'wordbank',
        prompt: '',
        points: 1,
        text: '',
        wordPool: [],
        correctSequence: [],
      }
    case 'flashcard':
      return { id, type: 'flashcard', prompt: '', points: 1, front: '', back: '' }
    case 'hotspot':
      return {
        id,
        type: 'hotspot',
        prompt: '',
        points: 1,
        image: '',
        hotspots: [],
        correctHotspotIds: [],
      }
    case 'likert':
      return {
        id,
        type: 'likert',
        prompt: '',
        points: 1,
        scale: ['Hoàn toàn không đồng ý', 'Không đồng ý', 'Trung lập', 'Đồng ý', 'Hoàn toàn đồng ý'],
      }
    case 'audio':
      return {
        id,
        type: 'audio',
        prompt: '',
        points: 1,
        audio: '',
        answerType: 'mcq',
        answer: { type: 'mcq', options: [], correctOptionId: '' },
      }
    case 'video':
      return {
        id,
        type: 'video',
        prompt: '',
        points: 1,
        video: '',
        answerType: 'mcq',
        answer: { type: 'mcq', options: [], correctOptionId: '' },
      }
    case 'memory':
      return {
        id,
        type: 'memory',
        prompt: '',
        points: 1,
        pairs: [
          { id: `${id}-p1`, face1: '', face2: '' },
          { id: `${id}-p2`, face1: '', face2: '' },
        ],
        gridSize: '2x3',
      }
    case 'wheel':
      return {
        id,
        type: 'wheel',
        prompt: '',
        points: 1,
        segments: [
          { id: `${id}-s1`, text: '', color: '#dc8cdb', weight: 1 },
          { id: `${id}-s2`, text: '', color: '#f6bf9f', weight: 1 },
        ],
      }
    default:
      throw new Error(`Unknown question type: ${type}`)
  }
}

export const TYPE_LABELS = {
  mcq: { label: 'MCQ (1 đáp án)', icon: '⭕', description: 'Chọn 1 đáp án đúng' },
  multi: { label: 'Multi-select', icon: '☑️', description: 'Chọn nhiều đáp án đúng' },
  truefalse: { label: 'Đúng / Sai', icon: '✓✗', description: 'Câu hỏi Đúng hoặc Sai' },
  matching: { label: 'Nối cặp', icon: '🔗', description: 'Nối item trái với item phải' },
  fillblank: { label: 'Điền từ', icon: '✏️', description: 'Điền từ vào chỗ trống' },
  ordering: { label: 'Sắp xếp', icon: '↕️', description: 'Kéo thả sắp xếp thứ tự' },
  wordbank: { label: 'Word bank', icon: '📝', description: 'Chọn từ trong pool để điền' },
  flashcard: { label: 'Flashcard', icon: '🃏', description: 'Thẻ 2 mặt lật học' },
  hotspot: { label: 'Hotspot', icon: '🎯', description: 'Click đúng vùng trên ảnh' },
  likert: { label: 'Likert scale', icon: '📊', description: 'Thang đánh giá 5-7 mức' },
  audio: { label: 'Audio prompt', icon: '🔊', description: 'Nghe audio rồi trả lời' },
  video: { label: 'Video prompt', icon: '🎬', description: 'Xem video rồi trả lời' },
  memory: { label: 'Memory game', icon: '🧠', description: 'Lật thẻ ghép cặp' },
  wheel: { label: 'Spin wheel', icon: '🎡', description: 'Vòng quay chọn random' },
}

/**
 * Chuẩn hoá `showFeedback` về enum của BE.
 *
 * Giao diện dùng `immediate` (hiện đáp án ngay sau từng câu) còn BE dùng
 * `always` — cùng ý nghĩa, khác tên. Gửi thẳng `immediate` sẽ bị Zod chặn
 * 422 với message kỹ thuật.
 */
const FEEDBACK_TO_API = { immediate: 'always', 'after-submit': 'after-submit', never: 'never' }

/**
 * Đổi quiz từ shape của `QuizBuilder` sang payload `POST /quizzes`.
 *
 * Khác biệt phải xử lý:
 *  - `id` bỏ hết: quiz và câu hỏi do BE sinh id (`qz-...`, `qz-...-q1`). Gửi id
 *    lên sẽ bị từ chối và còn nguy hiểm hơn là ghi đè quiz của người khác.
 *  - `showFeedback`: `immediate` → `always`.
 *  - `points`: BE bắt buộc ≥ 1, `QuizBuilder` cho phép 0 (câu không tính điểm)
 *    → kẹp lên 1 để không bị chặn cả bài vì 1 câu 0 điểm.
 *  - Phần đặc thù của từng dạng (`options`, `blanks`, `pairs`...) nhét vào
 *    `payload` — BE đọc đáp án từ đó, không để nổi ở cấp câu.
 *
 * @param {object} quiz
 * @returns {object} payload đúng schema của BE
 */
export function toQuizApiBody(quiz) {
  return {
    title: (quiz?.title || '').trim(),
    description: quiz?.description?.trim() || null,
    passingScore: Math.min(Math.max(Number(quiz?.passingScore ?? 70), 0), 100),
    showFeedback: FEEDBACK_TO_API[quiz?.showFeedback] ?? 'after-submit',
    questions: (quiz?.questions || []).map((q) => {
      const { id: _id, type, prompt, points, explanation, ...rest } = q
      return {
        type,
        prompt: (prompt || '').trim(),
        points: Math.max(1, Math.min(Number(points ?? 1), 100)),
        explanation: explanation?.trim() || null,
        topic: rest.topic ?? null,
        payload: rest,
      }
    }),
  }
}
