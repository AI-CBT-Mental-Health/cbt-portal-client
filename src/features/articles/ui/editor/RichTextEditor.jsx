import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import { useEffect } from 'react'

import { EditorToolbar } from './EditorToolbar'
import { buildArticleExtensions } from './extensions'

import { cn } from '@/lib/utils'

/** TipTap serialises an empty document as an empty paragraph. */
const EMPTY_DOC = '<p></p>'

/**
 * Word-like rich text editor (TipTap) that reads/writes HTML.
 *
 * The output is the same HTML the article page renders, and the content area
 * uses the shared `article-content` styles, so what the admin sees while
 * typing matches the public page.
 *
 * @param {object} props
 * @param {string} props.id - id of the editable element (for <Label htmlFor>)
 * @param {string} props.value - HTML
 * @param {(html: string) => void} props.onChange
 * @param {string} [props.placeholder]
 * @param {number} [props.maxLength] - character limit of the visible text
 * @param {string} [props.ariaLabel]
 * @param {string} [props.className]
 */
export function RichTextEditor({
  id,
  value,
  onChange,
  placeholder = 'Bắt đầu viết nội dung bài viết…',
  maxLength,
  ariaLabel = 'Nội dung bài viết',
  className,
}) {
  const editor = useEditor({
    extensions: buildArticleExtensions({ placeholder, limit: maxLength }),
    content: value || '',
    // Avoid SSR/hydration mismatch warnings; this app renders client-side only.
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        id,
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': ariaLabel,
        class: 'article-content min-h-[320px] px-5 py-4 focus:outline-none',
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML()
      onChange(html === EMPTY_DOC ? '' : html)
    },
  })

  // Sync external value changes (e.g. form reset) without clobbering typing.
  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    const current = editor.getHTML()
    const next = value || ''
    if (next !== current && !(next === '' && current === EMPTY_DOC)) {
      editor.commands.setContent(next, { emitUpdate: false })
    }
  }, [editor, value])

  const characters = useEditorState({
    editor,
    selector: ({ editor: ed }) => ed?.storage.characterCount?.characters() ?? 0,
  })

  if (!editor) return null

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-slate-300 bg-[var(--color-surface)]',
        'focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/30',
        className,
      )}
    >
      <EditorToolbar editor={editor} />
      <div className="max-h-[55vh] overflow-y-auto">
        <EditorContent editor={editor} />
      </div>
      <div className="flex justify-end border-t border-slate-200 px-3 py-1.5 text-[11px] tabular-nums text-slate-500">
        {characters.toLocaleString('vi-VN')}
        {maxLength ? ` / ${maxLength.toLocaleString('vi-VN')}` : ''} ký tự
      </div>
    </div>
  )
}
