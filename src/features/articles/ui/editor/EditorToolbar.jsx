import { useEditorState } from '@tiptap/react'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  List,
  ListOrdered,
  Minus,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Subscript,
  Superscript,
  TextQuote,
  Underline,
  Undo2,
} from 'lucide-react'

import { ColorPicker } from './ColorPicker'
import { ImageButton } from './ImageButton'
import { LinkButton } from './LinkButton'
import { TableMenu } from './TableMenu'
import { ToolbarButton, ToolbarDivider } from './ToolbarButton'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const BLOCK_OPTIONS = [
  { value: 'paragraph', label: 'Đoạn văn' },
  { value: 'h2', label: 'Tiêu đề 1' },
  { value: 'h3', label: 'Tiêu đề 2' },
  { value: 'h4', label: 'Tiêu đề 3' },
]

const ALIGN_OPTIONS = [
  { value: 'left', label: 'Căn trái', icon: AlignLeft },
  { value: 'center', label: 'Căn giữa', icon: AlignCenter },
  { value: 'right', label: 'Căn phải', icon: AlignRight },
  { value: 'justify', label: 'Căn đều hai bên', icon: AlignJustify },
]

/** Snapshot of toolbar state; `useEditorState` re-renders only when it changes. */
function selectToolbarState({ editor }) {
  const level = [2, 3, 4].find((l) => editor.isActive('heading', { level: l }))
  return {
    block: level ? `h${level}` : 'paragraph',
    bold: editor.isActive('bold'),
    italic: editor.isActive('italic'),
    underline: editor.isActive('underline'),
    strike: editor.isActive('strike'),
    subscript: editor.isActive('subscript'),
    superscript: editor.isActive('superscript'),
    bulletList: editor.isActive('bulletList'),
    orderedList: editor.isActive('orderedList'),
    blockquote: editor.isActive('blockquote'),
    align: ALIGN_OPTIONS.find((a) => editor.isActive({ textAlign: a.value }))?.value || 'left',
    color: editor.getAttributes('textStyle').color || '',
    highlight: editor.getAttributes('highlight').color || '',
    link: editor.isActive('link'),
    linkHref: editor.getAttributes('link').href || '',
    table: editor.isActive('table'),
    canUndo: editor.can().undo(),
    canRedo: editor.can().redo(),
  }
}

function setBlock(editor, value) {
  const chain = editor.chain().focus()
  if (value === 'paragraph') chain.setParagraph().run()
  else chain.setHeading({ level: Number(value.slice(1)) }).run()
}

/**
 * Word-like ribbon for the article editor. All commands come from TipTap
 * extensions configured in `extensions.js`.
 *
 * @param {{editor: import('@tiptap/react').Editor}} props
 */
export function EditorToolbar({ editor }) {
  const state = useEditorState({ editor, selector: selectToolbarState })
  const run = (fn) => () => fn(editor.chain().focus()).run()

  return (
    <div
      role="toolbar"
      aria-label="Định dạng nội dung"
      className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50/95 px-1.5 py-1 backdrop-blur"
    >
      <ToolbarButton
        label="Hoàn tác (Ctrl+Z)"
        disabled={!state.canUndo}
        onClick={run((c) => c.undo())}
      >
        <Undo2 />
      </ToolbarButton>
      <ToolbarButton
        label="Làm lại (Ctrl+Y)"
        disabled={!state.canRedo}
        onClick={run((c) => c.redo())}
      >
        <Redo2 />
      </ToolbarButton>
      <ToolbarDivider />

      <Select value={state.block} onValueChange={(v) => setBlock(editor, v)}>
        <SelectTrigger aria-label="Kiểu đoạn" className="h-8 w-[118px] border-slate-200 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {BLOCK_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <ToolbarDivider />

      <ToolbarButton label="Đậm (Ctrl+B)" active={state.bold} onClick={run((c) => c.toggleBold())}>
        <Bold />
      </ToolbarButton>
      <ToolbarButton
        label="Nghiêng (Ctrl+I)"
        active={state.italic}
        onClick={run((c) => c.toggleItalic())}
      >
        <Italic />
      </ToolbarButton>
      <ToolbarButton
        label="Gạch chân (Ctrl+U)"
        active={state.underline}
        onClick={run((c) => c.toggleUnderline())}
      >
        <Underline />
      </ToolbarButton>
      <ToolbarButton
        label="Gạch ngang"
        active={state.strike}
        onClick={run((c) => c.toggleStrike())}
      >
        <Strikethrough />
      </ToolbarButton>
      <ToolbarButton
        label="Chỉ số dưới"
        active={state.subscript}
        onClick={run((c) => c.toggleSubscript())}
      >
        <Subscript />
      </ToolbarButton>
      <ToolbarButton
        label="Chỉ số trên"
        active={state.superscript}
        onClick={run((c) => c.toggleSuperscript())}
      >
        <Superscript />
      </ToolbarButton>
      <ColorPicker editor={editor} mode="text" value={state.color} />
      <ColorPicker editor={editor} mode="highlight" value={state.highlight} />
      <ToolbarDivider />

      {ALIGN_OPTIONS.map(({ value, label, icon: Icon }) => (
        <ToolbarButton
          key={value}
          label={label}
          active={state.align === value}
          onClick={run((c) => c.setTextAlign(value))}
        >
          <Icon />
        </ToolbarButton>
      ))}
      <ToolbarDivider />

      <ToolbarButton
        label="Danh sách dấu chấm"
        active={state.bulletList}
        onClick={run((c) => c.toggleBulletList())}
      >
        <List />
      </ToolbarButton>
      <ToolbarButton
        label="Danh sách đánh số"
        active={state.orderedList}
        onClick={run((c) => c.toggleOrderedList())}
      >
        <ListOrdered />
      </ToolbarButton>
      <ToolbarButton
        label="Trích dẫn"
        active={state.blockquote}
        onClick={run((c) => c.toggleBlockquote())}
      >
        <TextQuote />
      </ToolbarButton>
      <ToolbarButton label="Đường kẻ ngang" onClick={run((c) => c.setHorizontalRule())}>
        <Minus />
      </ToolbarButton>
      <ToolbarDivider />

      <LinkButton editor={editor} active={state.link} href={state.linkHref} />
      <ImageButton editor={editor} />
      <TableMenu editor={editor} inTable={state.table} />
      <ToolbarDivider />

      <ToolbarButton label="Xoá định dạng" onClick={run((c) => c.unsetAllMarks().clearNodes())}>
        <RemoveFormatting />
      </ToolbarButton>
    </div>
  )
}
