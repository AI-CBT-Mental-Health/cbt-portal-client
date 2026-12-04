import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { CBT_MODULE_CONTENT } from '@/features/curricula/data/cbtModuleText'
import { CBT_REFERENCE_CATALOG } from '@/features/curricula/data/cbtReferenceCatalog'
import { remarkBookLineBreaks } from '@/features/curricula/domain/bookDisplay'

export function ModuleDetailDialog({ module, onClose, onCloseAutoFocus }) {
  if (!module) return null
  const worksheets = CBT_REFERENCE_CATALOG.worksheets.filter((item) =>
    module.worksheetIds.includes(item.id),
  )

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        onCloseAutoFocus={onCloseAutoFocus}
        aria-describedby={undefined}
        className="flex max-w-4xl flex-col gap-0 overflow-hidden p-0"
      >
        <header className="space-y-2 border-b p-5 pr-12">
          <DialogTitle className="leading-relaxed">
            Module {module.number}: {module.title}
          </DialogTitle>
        </header>
        <div className="min-h-0 space-y-6 overflow-y-auto overscroll-contain p-5">
          {worksheets.length > 0 && (
            <section
              className="rounded-lg bg-slate-50 p-4"
              aria-label="Tài liệu thực hành liên quan"
            >
              <h3 className="text-sm font-semibold">Tài liệu thực hành liên quan</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
                {worksheets.map((worksheet) => (
                  <li key={worksheet.id}>{worksheet.title}</li>
                ))}
              </ul>
            </section>
          )}
          <article className="space-y-3 text-sm leading-7 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-5 [&_h3]:font-semibold [&_h4]:mt-4 [&_h4]:font-medium [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_table]:w-full [&_td]:border [&_td]:p-3 [&_td]:align-top [&_th]:border [&_th]:bg-slate-50 [&_th]:p-3 [&_th]:text-left [&_th]:align-top [&_blockquote]:border-l-4 [&_blockquote]:pl-4 [&_a]:text-brand-700 [&_a]:underline">
            <Markdown
              remarkPlugins={[remarkGfm, remarkBookLineBreaks]}
              skipHtml
              components={{
                pre: ({ children }) => (
                  <pre
                    tabIndex={0}
                    role="region"
                    aria-label="Sơ đồ minh họa, có thể cuộn ngang"
                    className="max-w-full overflow-x-auto rounded-lg border bg-slate-50 p-4 font-mono text-xs leading-6"
                  >
                    {children}
                  </pre>
                ),
                table: ({ children }) => (
                  <div
                    className="max-w-full overflow-x-auto rounded-lg border"
                    tabIndex={0}
                    role="region"
                    aria-label="Bảng nội dung module"
                  >
                    <table>{children}</table>
                  </div>
                ),
              }}
            >
              {CBT_MODULE_CONTENT[module.id]?.content || 'Chưa có nội dung cho module này.'}
            </Markdown>
          </article>
        </div>
      </DialogContent>
    </Dialog>
  )
}
