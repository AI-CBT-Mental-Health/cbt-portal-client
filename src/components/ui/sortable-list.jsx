/**
 * @file SortableList — generic drag-to-reorder list.
 *
 * Wrapper quanh `@dnd-kit/sortable` (đã cài sẵn, xem package.json). Muc
 * tieu: bat ky admin page nao muon sap xep lai noi dung deu chi can:
 *
 *   <SortableList
 *     items={items}
 *     keyOf={(it) => it.id}
 *     onReorder={async (next) => await reorder(next.map((it) => it.id))}
 *     renderItem={(it, { handle, isDragging }, index) => (
 *       <div className="flex items-center gap-2">
 *         {handle}
 *         {index + 1}. {it.title}
 *       </div>
 *     )}
 *   />
 *
 * Thiet ke:
 *  - SortableItem bọc toàn bộ row (gắn ref, style, attributes, isDragging
 *    vào root) — khi kéo thì cả row di chuyển, KHÔNG chỉ grip như bản cũ.
 *  - Drag handle riêng (GripVertical) chỉ nhận `listeners` để trigger drag
 *    — UX giong Notion, Linear, Trello. Tránh click nhầm nút Edit/Delete
 *    khi bắt đầu kéo.
 *  - **Optimistic update** với signature tracking: cập nhật UI ngay khi thả,
 *    rollback nếu `onReorder` throw. Sync từ server qua signature so sánh
 *    thứ tự id (KHÔNG dùng reference) — tránh re-sync vô hạn.
 *  - **Quan trọng**: Khi parent pass `items` mới từ React Query refetch
 *    (cùng signature, vd sau khi move nhưng data không đổi), ta KHÔNG
 *    reset local. Chỉ reset khi signature THỰC SỰ khác (thứ tự id khác).
 *  - Animation:
 *      + transition 200ms cubic-bezier mượt khi reorder
 *      + scale 1.02 + shadow nâng + outline brand khi đang kéo
 *  - PointerSensor activation distance = 5px (giống SchedulePage) tránh
 *    kéo nhầm khi click vào row.
 *  - touch-none + cursor-grab để mobile/desktop đều dùng được.
 *
 * Tham khao pattern: src/features/schedule/ui/SchedulePage.jsx.
 */

import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import { useState } from 'react'

import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { cn } from '@/lib/utils'

/**
 * Nut keo rieng. Dat o dau row tuy y; chi can nắm vao nut nay moi keo duoc.
 * Props:
 *   - listeners: tu SortableItem truyen vao (spreads vao button de nhan su kien)
 *   - isDragging: de highlight khi dang keo
 */
export function DragHandle({ listeners, isDragging, className }) {
  return (
    <button
      type="button"
      {...listeners}
      aria-label="Kéo để sắp xếp lại"
      className={cn(
        'inline-flex h-8 w-8 shrink-0 cursor-grab touch-none items-center justify-center',
        'rounded text-[var(--color-muted)] transition-colors duration-150',
        'hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]',
        'active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]',
        isDragging && 'text-[var(--color-brand-600)]',
        className,
      )}
    >
      <GripVertical className="h-4 w-4" />
    </button>
  )
}

/**
 * SortableItem — bọc toàn bộ row. Caller truyền children (thường là một
 * <li>/<div> chứa DragHandle + nội dung). Hook useSortable phải được gắn
 * vào root của row, KHÔNG chỉ vào handle — nếu không cả row không dịch
 * chuyển được khi kéo.
 */
function SortableItem({ id, children }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  // dnd-kit set transform = null khi không kéo; toString để tránh warning.
  // Transition 200ms cubic-bezier cho cảm giác mượt khi reorder các item khác.
  const style = {
    transform: CSS.Transform.toString(transform),
    transition: transition ?? 'transform 200ms cubic-bezier(0.2, 0, 0, 1)',
    zIndex: isDragging ? 50 : 'auto',
    position: 'relative',
  }

  return (
    <li
      ref={setNodeRef}
      style={style}
      {...attributes}
      role="listitem"
      className={cn(
        'transition-shadow duration-200',
        isDragging &&
          'scale-[1.02] shadow-xl ring-2 ring-[var(--color-brand-400)] ring-offset-2 ring-offset-[var(--color-surface)] rounded-lg bg-[var(--color-surface)]',
      )}
    >
      {children({ listeners, isDragging })}
    </li>
  )
}

/**
 * Tính signature (chuỗi ids nối |) để phát hiện thay đổi thứ tự từ server.
 * Dùng `string`-coerce để chịu được cả number id lẫn string id.
 */
function computeSig(items, keyOf) {
  if (!Array.isArray(items)) return ''
  return items.map((it) => String(keyOf(it))).join('|')
}

/**
 * SortableList — generic drag-to-reorder.
 *
 * @template T
 * @param {object} props
 * @param {T[]} props.items — danh sach hien tai (da sort theo thu tu backend)
 * @param {(item: T) => string} props.keyOf — id duy nhat moi item
 * @param {(item: T, helpers: { handle: React.ReactNode, isDragging: boolean }, index: number) => React.ReactNode} props.renderItem
 *        — render moi row. `helpers.handle` la DragHandle (đã gắn listeners)
 *        — caller đặt nó ở đâu tùy ý. `helpers.isDragging` để style riêng.
 * @param {(newOrder: T[]) => Promise<void>} props.onReorder
 *        — goi API luu. **PHẢI throw** khi loi de SortableList rollback.
 *        Khong throw = coi nhu thanh cong, UI giu nguyen thu tu moi.
 * @param {React.ReactNode} [props.emptyState] — UI khi list rong.
 * @param {string} [props.className] — class cho <ul>.
 * @param {(err: Error) => void} [props.onError] — thong bao loi (toast/log).
 *        Mac dinh chi log ra console; caller nen truyen notify.error.
 */
export function SortableList({ items, keyOf, renderItem, onReorder, emptyState, className, onError }) {
  // `local.list` = list dang hien thi (co the la optimistic).
  // `local.sig` = signature cua local.list.
  // Khi user keo tha thanh cong: setLocal voi thu tu moi. Khi React Query
  // refetch xong, neu server data co CUNG signature (cung thu tu ids) →
  // khong can reset. Neu khac → reset theo server (server la source of truth).
  //
  // Luu y quan trong: khi React Query dang refetch, `items` prop van la data
  // CŨ tu cache. Neu ta so sánh `sig` (tu items cu) voi `local.sig` (tu
  // optimistic) → sig cu thuong khac local.sig (moi) → trigger setLocal reset
  // → mat optimistic. Vi vay ta KHONG reset ngay khi signature khac; thay
  // vao do, so sánh voi `serverSig` — signature LAN CUOI da thay tu server
  // khi khong co pending reorder. Neu signature items prop === serverSig →
  // items CUNG thu tu voi lan refetch truoc → local hop le, giu nguyen.
  // Neu items prop khac serverSig → server vua tra data moi → reset.
  const sig = computeSig(items, keyOf)
  const [local, setLocal] = useState(() => ({ sig, list: items }))
  const [serverSig, setServerSig] = useState(sig)

  // Detect khi server tra data thuc su moi (khac lan refetch truoc).
  // Va detect khi user dang keo tha (local.sig khac serverSig).
  // Reset local chi khi: server tra data moi VA user khong co pending
  // reorder (local.sig === serverSig truoc do).
  //
  // Thuc ra pattern don gian hon: theo doi `serverSig` qua useRef/setState,
  // reset local khi `sig !== serverSig` VA `local.sig === serverSig` (tuc la
  // local chua co pending optimistic).
  if (sig !== serverSig) {
    // Server vua refetch xong voi thu tu moi.
    if (local.sig === serverSig) {
      // Khong co pending reorder → set local theo server data.
      setLocal({ sig, list: items })
    }
    // Co pending reorder (local.sig !== serverSig) → giu local, cap nhat
    // serverSig de lan refetch sau co the so sanh.
    setServerSig(sig)
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  )

  const handleDragEnd = async (event) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const list = local.list
    const oldIdx = list.findIndex((it) => String(keyOf(it)) === String(active.id))
    const newIdx = list.findIndex((it) => String(keyOf(it)) === String(over.id))
    if (oldIdx < 0 || newIdx < 0) return

    const next = arrayMove(list, oldIdx, newIdx)
    const nextSig = computeSig(next, keyOf)
    const snapshot = { sig: local.sig, list: local.list }
    setLocal({ sig: nextSig, list: next }) // optimistic
    try {
      await onReorder(next)
      // Thanh cong: giu nguyen local. React Query se invalidate → refetch.
      // Khi refetch xong:
      //   - Neu server data giong local (cung thu tu) → serverSig cap nhat
      //     nhung local.sig === serverSig, khong co gi thay doi.
      //   - Neu server data khac (vi ly do khac) → setServerSig(sig moi) →
      //     local.sig !== serverSig → khong reset (co pending optimistic) →
      //     giu local → user se thay thu tu "pending" cho den khi reload.
    } catch (err) {
      // Rollback ve snapshot. serverSig giu nguyen.
      setLocal(snapshot)
      if (onError) onError(err)
      else console.error('[SortableList] reorder failed:', err)
    }
  }

  const display = local.list
  if (!Array.isArray(items) || items.length === 0) {
    return emptyState ?? null
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={display.map(keyOf)} strategy={verticalListSortingStrategy}>
        <ScrollView label="Danh sách có thể sắp xếp" items={display} renderPage={(pageItems, _pageIndex, offset) => <ul className={cn('space-y-2', className)} role="list">
          {pageItems.map((it, index) => (
            <SortableItem key={keyOf(it)} id={keyOf(it)}>
              {({ listeners, isDragging }) => {
                const handle = (
                  <DragHandle listeners={listeners} isDragging={isDragging} />
                )
                return renderItem(it, { handle, isDragging }, offset + index)
              }}
            </SortableItem>
          ))}
        </ul>} />
      </SortableContext>
    </DndContext>
  )
}
