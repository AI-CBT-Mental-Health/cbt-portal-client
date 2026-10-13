/**
 * @file excelParser — parse .xlsx/.csv file → questions[].
 *
 * Template Excel columns:
 *   type | prompt | optionA | optionB | optionC | optionD | correct | explanation
 *
 * Logic:
 * - .xlsx → SheetJS (lazy load, ~120KB)
 * - .csv  → native split
 * - Validate mỗi row → trả về { questions, errors, warnings }
 */

import { emptyQuestion } from './quizSchema'

/**
 * Parse CSV text to rows.
 * @param {string} text
 * @returns {string[][]}
 */
function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  return lines.map((line) => {
    // Simple CSV parser (no quoted commas support — fine for our template)
    return line.split(',').map((cell) => cell.trim())
  })
}

/**
 * Parse file (File or Blob) to questions.
 * @param {File} file
 * @returns {Promise<{ questions: object[], errors: string[] }>}
 */
export async function parseQuizFile(file) {
  const ext = file.name.split('.').pop().toLowerCase()

  if (ext === 'csv') {
    const text = await file.text()
    return parseQuizFromRows(parseCsv(text))
  }

  if (ext === 'xlsx' || ext === 'xls') {
    // Lazy-load SheetJS to avoid 120KB in initial bundle
    const XLSX = await import('xlsx')
    const buffer = await file.arrayBuffer()
    const wb = XLSX.read(buffer, { type: 'array' })
    const ws = wb.Sheets[wb.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1 })
    return parseQuizFromRows(rows)
  }

  return {
    questions: [],
    errors: [`Định dạng file "${ext}" không được hỗ trợ. Dùng .csv hoặc .xlsx`],
  }
}

/**
 * Parse rows (already extracted from CSV/XLSX) to questions.
 * @param {string[][]} rows
 * @returns {{ questions: object[], errors: string[] }}
 */
function parseQuizFromRows(rows) {
  const questions = []
  const errors = []

  if (rows.length === 0) {
    return { questions, errors: ['File rỗng'] }
  }

  // Detect header (first row contains "type" or "prompt")
  const headerRow = rows[0].map((c) => String(c).toLowerCase().trim())
  const hasHeader = headerRow.includes('type') || headerRow.includes('prompt')
  const dataRows = hasHeader ? rows.slice(1) : rows

  const typeCol = hasHeader ? headerRow.indexOf('type') : 0
  const promptCol = hasHeader ? headerRow.indexOf('prompt') : 1
  const optACol = hasHeader ? headerRow.indexOf('optiona') : 2
  const optBCol = hasHeader ? headerRow.indexOf('optionb') : 3
  const optCCol = hasHeader ? headerRow.indexOf('optionc') : 4
  const optDCol = hasHeader ? headerRow.indexOf('optiond') : 5
  const correctCol = hasHeader ? headerRow.indexOf('correct') : 6
  const explCol = hasHeader ? headerRow.indexOf('explanation') : 7

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i]
    if (!row || row.every((c) => !c)) continue // skip empty rows

    const rowNum = i + (hasHeader ? 2 : 1)
    try {
      const type = String(row[typeCol] || '').trim().toLowerCase()
      const prompt = String(row[promptCol] || '').trim()

      if (!type) {
        errors.push(`Dòng ${rowNum}: thiếu "type"`)
        continue
      }
      if (!prompt) {
        errors.push(`Dòng ${rowNum}: thiếu "prompt"`)
        continue
      }

      const base = emptyQuestion(type, i)
      base.prompt = prompt
      base.explanation = explCol >= 0 ? String(row[explCol] || '').trim() : undefined

      switch (type) {
        case 'mcq': {
          const options = []
          if (row[optACol]) options.push({ id: `${base.id}-o1`, text: String(row[optACol]).trim() })
          if (row[optBCol]) options.push({ id: `${base.id}-o2`, text: String(row[optBCol]).trim() })
          if (row[optCCol]) options.push({ id: `${base.id}-o3`, text: String(row[optCCol]).trim() })
          if (row[optDCol]) options.push({ id: `${base.id}-o4`, text: String(row[optDCol]).trim() })

          if (options.length < 2) {
            errors.push(`Dòng ${rowNum}: MCQ cần ít nhất 2 options`)
            continue
          }

          base.options = options
          const correctLetter = String(row[correctCol] || 'A').trim().toUpperCase()
          const idx = correctLetter.charCodeAt(0) - 65 // A=0, B=1, ...
          if (idx >= 0 && idx < options.length) {
            base.correctOptionId = options[idx].id
          } else {
            errors.push(`Dòng ${rowNum}: correct "${correctLetter}" ngoài phạm vi (A-${String.fromCharCode(65 + options.length - 1)})`)
            continue
          }
          break
        }

        case 'multi': {
          const options = []
          if (row[optACol]) options.push({ id: `${base.id}-o1`, text: String(row[optACol]).trim() })
          if (row[optBCol]) options.push({ id: `${base.id}-o2`, text: String(row[optBCol]).trim() })
          if (row[optCCol]) options.push({ id: `${base.id}-o3`, text: String(row[optCCol]).trim() })
          if (row[optDCol]) options.push({ id: `${base.id}-o4`, text: String(row[optDCol]).trim() })

          if (options.length < 2) {
            errors.push(`Dòng ${rowNum}: Multi cần ít nhất 2 options`)
            continue
          }
          base.options = options

          // Correct format: "A,C" or "A, C" or "AC"
          const correctStr = String(row[correctCol] || '').trim().toUpperCase()
          const letters = correctStr.split(/[,\s]+/).filter(Boolean)
          const correctIds = []
          for (const letter of letters) {
            const idx = letter.charCodeAt(0) - 65
            if (idx >= 0 && idx < options.length) {
              correctIds.push(options[idx].id)
            }
          }
          if (correctIds.length === 0) {
            errors.push(`Dòng ${rowNum}: correct "${correctStr}" không hợp lệ`)
            continue
          }
          base.correctOptionIds = correctIds
          break
        }

        case 'truefalse': {
          const correctStr = String(row[correctCol] || '').trim().toLowerCase()
          base.correct = ['true', 't', 'đúng', '1', 'yes'].includes(correctStr)
          break
        }

        case 'fillblank': {
          base.text = String(row[optACol] || '').trim() // column 3 is "text" content
          if (!base.text.includes('___')) {
            errors.push(`Dòng ${rowNum}: FillBlank cần có ít nhất 1 "___" trong text`)
            continue
          }
          const correctStr = String(row[correctCol] || '').trim()
          base.blanks = correctStr.split('|').map((b, idx) => ({
            id: `${base.id}-b${idx + 1}`,
            correctAnswers: b.split('/').map((a) => a.trim()).filter(Boolean),
            caseSensitive: false,
          }))
          break
        }

        default: {
          errors.push(`Dòng ${rowNum}: type "${type}" chưa hỗ trợ import. Tạo thủ công.`)
          continue
        }
      }

      questions.push(base)
    } catch (err) {
      errors.push(`Dòng ${rowNum}: lỗi parse — ${err.message}`)
    }
  }

  return { questions, errors }
}

/**
 * Generate CSV template string (for download).
 * @returns {string}
 */
export function getCsvTemplate() {
  return [
    'type,prompt,optionA,optionB,optionC,optionD,correct,explanation',
    'mcq,2 + 2 = ?,3,4,5,6,B,Cộng cơ bản',
    'truefalse,Bầu trời màu xanh?,,,, ,TRUE,Mặc định',
    'multi,Chọn số chẵn:,1,2,3,4,"B,D",Số chẵn chia hết cho 2',
    'fillblank,Tôi ___ ___ học,đi nhà trường,,, ,"đi|nhà",Từ điển trong câu',
  ].join('\n')
}
