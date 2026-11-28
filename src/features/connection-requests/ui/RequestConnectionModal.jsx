/**
 * RequestConnectionModal — drawer "Yêu cầu kết nối" theo ngôn ngữ Apple HIG.
 *
 * Luồng nghiệp vụ: client chỉ *bày tỏ nguyện vọng* kết nối với một tham vấn
 * viên. Yêu cầu được chuyển tới **giám sát viên**, người xem hồ sơ đánh giá
 * ban đầu rồi duyệt hoặc đề xuất tham vấn viên khác. Vì vậy client KHÔNG
 * nhập lời nhắn hay khung giờ — hai trường đó chỉ tạo cảm giác yêu cầu được
 * gửi trực tiếp cho tham vấn viên.
 *
 * Design: surface trắng, header material mờ, nhóm nội dung `rounded-2xl` trên
 * nền `surface-2`, phản hồi tức thì khi nhấn (Button primitive lo phần press
 * scale), footer dính đáy với CTA capsule.
 *
 * @file features/connection-requests/ui/RequestConnectionModal.jsx
 */

import { ArrowRight, Check, Loader2, ShieldCheck, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import {
  explainCreateError,
  filterPending,
  useCreateConnectionRequest,
  useMyConnectionRequests,
} from '@/features/connection-requests/data/useConnectionRequests'
import { connectionEligibility } from '@/features/connection-requests/domain/connectionEligibility'
import { counselorInitials } from '@/features/counselors/domain/matchTone'
import { cn } from '@/lib/utils'
import { getCurrentUser } from '@/stores/authStore'

/** Số yêu cầu pending tối đa. */
const MAX_PENDING = 3

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {object} props.counselor — shape từ `useCounselor(id)`
 */
export function RequestConnectionModal({ open, onClose, counselor }) {
  if (!counselor || !open) return null

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose?.()
      }}
    >
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full gap-0 border-l-0 bg-[var(--color-surface)] p-0 shadow-2xl sm:max-w-[26rem]"
      >
        <ConnectionRequestSheet counselor={counselor} onClose={onClose} />
      </SheetContent>
    </Sheet>
  )
}

/**
 * Nội dung drawer, tách khỏi Radix để test được bằng render tĩnh.
 *
 * @param {{ counselor: object, onClose?: function }} props
 */
export function ConnectionRequestSheet({ counselor, onClose }) {
  const user = getCurrentUser()
  const isClient = user?.role === 'client'

  const [errorMsg, setErrorMsg] = useState('')
  const [success, setSuccess] = useState(false)

  const {
    data: myReqData,
    isLoading: requestsLoading,
    isError: requestsError,
  } = useMyConnectionRequests()
  const eligibility = connectionEligibility(
    myReqData?.requests,
    counselor.id,
    myReqData?.assignedCounselorId,
  )
  const pendingCount = useMemo(() => filterPending(myReqData?.requests).length, [myReqData])
  const remaining = Math.max(0, MAX_PENDING - pendingCount)
  const quotaFull = remaining <= 0

  const createMutation = useCreateConnectionRequest()

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMsg('')
    if (requestsLoading || requestsError || !eligibility.allowed) {
      setErrorMsg(
        requestsError ? 'Chưa kiểm tra được trạng thái. Vui lòng thử lại.' : eligibility.message,
      )
      return
    }
    if (quotaFull) {
      setErrorMsg(
        `Bạn đã gửi tối đa ${MAX_PENDING} yêu cầu đang chờ. Huỷ bớt một yêu cầu trước khi gửi yêu cầu mới.`,
      )
      return
    }
    try {
      await createMutation.mutateAsync({ counselorId: counselor.id })
      setSuccess(true)
    } catch (err) {
      setErrorMsg(explainCreateError(err))
    }
  }

  if (!isClient) {
    return (
      <SheetFrame onClose={onClose} title="Yêu cầu kết nối">
        <div className="px-5 py-5">
          <p className="rounded-2xl bg-[var(--color-surface-2)] p-4 text-[13px] leading-relaxed text-slate-600">
            Tính năng này chỉ dành cho tài khoản bệnh nhân.
          </p>
        </div>
      </SheetFrame>
    )
  }

  if (success) {
    return (
      <SheetFrame onClose={onClose} title="Đã gửi yêu cầu">
        <div className="ed-rise flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <span
            className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-700"
            aria-hidden="true"
          >
            <Check className="h-8 w-8" strokeWidth={2.2} />
          </span>
          <h2 className="mt-5 text-balance text-2xl font-semibold tracking-[-0.02em] text-slate-900">
            Yêu cầu đã được gửi
          </h2>
          <p className="mt-2 max-w-xs text-pretty text-[14px] leading-relaxed text-slate-600">
            Giám sát viên sẽ xem hồ sơ của bạn và phản hồi về{' '}
            <strong className="font-semibold text-slate-900">{counselor.fullName}</strong> trong
            thời gian sớm nhất.
          </p>
          <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-slate-500">
            Theo dõi tiến trình trong mục{' '}
            <em className="not-italic font-medium text-slate-700">Yêu cầu kết nối</em>.
          </p>
        </div>
        <SheetFooterBar>
          <Button
            variant="brand"
            onClick={onClose}
            className="h-11 w-full rounded-full text-[15px]"
          >
            Xong
          </Button>
        </SheetFooterBar>
      </SheetFrame>
    )
  }

  return (
    <SheetFrame
      onClose={onClose}
      title="Yêu cầu kết nối"
      description={`Gửi đến ${counselor.fullName}`}
    >
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="ed-rise flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5">
          <CounselorCard counselor={counselor} />

          <div className="rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
            <p className="font-semibold">Kiểm tra chuyên môn trước khi kết nối</p>
            <p className="mt-1">
              Chuyên môn:{' '}
              {counselor.specialty?.length
                ? counselor.specialty.join(' · ')
                : 'Chưa có thông tin chuyên môn'}
            </p>
            <p className="mt-2">
              Nếu chuyên gia khác chuyên môn với nhu cầu của bạn, hãy nhờ giám sát viên xác nhận
              trước khi tiếp tục. Việc xem hồ sơ không có nghĩa chuyên gia đã được AI xác nhận phù
              hợp.
            </p>
          </div>

          <div role="status" className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
            {requestsLoading
              ? 'Đang kiểm tra trạng thái…'
              : requestsError
                ? 'Chưa tải được trạng thái kết nối. Vui lòng thử lại.'
                : eligibility.message}
            <p className="mt-2">
              Sau từ chối: tối đa 2 lần gửi lại, mỗi lần cách quyết định từ chối ít nhất 24 giờ.
            </p>
          </div>
          <QuotaBlock pendingCount={pendingCount} remaining={remaining} />

          <div className="flex items-start gap-2.5 rounded-2xl bg-brand-50 p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
            <p className="text-[13px] leading-relaxed text-brand-900">
              Yêu cầu được gửi tới <strong className="font-semibold">giám sát viên</strong>, không
              gửi trực tiếp cho tham vấn viên. Giám sát viên xem hồ sơ đánh giá ban đầu của bạn rồi
              duyệt, hoặc đề xuất một tham vấn viên phù hợp hơn.
            </p>
          </div>

          {errorMsg ? (
            <p
              role="alert"
              className="rounded-2xl bg-rose-50 p-3.5 text-[13px] leading-relaxed text-rose-800 ring-1 ring-rose-200"
            >
              {errorMsg}
            </p>
          ) : null}
        </div>

        <SheetFooterBar>
          <Button
            type="submit"
            variant="brand"
            disabled={
              createMutation.isPending ||
              quotaFull ||
              requestsLoading ||
              requestsError ||
              !eligibility.allowed
            }
            className="h-11 w-full rounded-full text-[15px]"
          >
            {createMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Đang gửi…
              </>
            ) : (
              <>
                Gửi yêu cầu
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </Button>
        </SheetFooterBar>
      </form>
    </SheetFrame>
  )
}

/**
 * Khung drawer: header material dính trên + vùng nội dung co giãn.
 *
 * @param {{ title: string, description?: string, onClose?: function, children: import('react').ReactNode }} props
 */
function SheetFrame({ title, description, onClose, children }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SheetHeader className="cbt-bar shrink-0 flex-row items-start justify-between gap-3 px-5 py-3.5">
        <div className="min-w-0 flex-1">
          <SheetTitle className="text-[17px] font-semibold tracking-[-0.01em] text-slate-900">
            {title}
          </SheetTitle>
          {description ? (
            <SheetDescription className="mt-0.5 truncate text-[13px] text-slate-500">
              {description}
            </SheetDescription>
          ) : null}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label="Đóng"
          className="shrink-0 rounded-full bg-slate-900/[0.05] text-slate-600 hover:bg-slate-900/[0.09]"
        >
          <X aria-hidden="true" />
        </Button>
      </SheetHeader>
      {children}
    </div>
  )
}

/** Footer dính đáy, nền mờ như một thanh công cụ iOS. */
function SheetFooterBar({ children }) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-t border-slate-900/[0.06] bg-white/85 px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
      {children}
    </div>
  )
}

/** Thẻ nhận diện tham vấn viên — nền grouped inset của Apple. */
function CounselorCard({ counselor }) {
  return (
    <div className="flex items-center gap-3.5 rounded-2xl bg-[var(--color-surface-2)] p-4">
      {counselor.avatar ? (
        <img
          src={toCdnUrl(counselor.avatar, { w: 88, h: 88, crop: 'fill', gravity: 'face' })}
          alt=""
          className="h-11 w-11 shrink-0 rounded-full object-cover"
        />
      ) : (
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[13px] font-semibold text-slate-600"
          aria-hidden="true"
        >
          {counselorInitials(counselor.fullName)}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold leading-tight text-slate-900">
          {counselor.fullName}
        </p>
        {counselor.title ? (
          <p className="mt-0.5 truncate text-[13px] text-slate-600">{counselor.title}</p>
        ) : null}
        {counselor.specialty?.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {counselor.specialty.slice(0, 3).map((s) => (
              <span
                key={s}
                className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600"
              >
                {s}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

/**
 * Hạn mức pending — cùng ngôn ngữ với `QuotaCard` ở trang "Yêu cầu của tôi":
 * một đoạn cho mỗi lượt, đọc được trong một cái liếc.
 */
function QuotaBlock({ pendingCount, remaining }) {
  const full = remaining <= 0
  return (
    <section
      aria-label="Hạn mức yêu cầu đang chờ"
      className="rounded-2xl bg-[var(--color-surface-2)] p-4"
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px] font-medium text-slate-600">Yêu cầu đang chờ</p>
        <p className="text-[15px] font-semibold tabular-nums text-slate-900">
          {pendingCount}
          <span className="text-slate-400">/{MAX_PENDING}</span>
        </p>
      </div>

      <div
        className="mt-2.5 flex gap-1.5"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={MAX_PENDING}
        aria-valuenow={Math.min(pendingCount, MAX_PENDING)}
        aria-label={`Đã dùng ${pendingCount} trên ${MAX_PENDING} lượt chờ`}
      >
        {Array.from({ length: MAX_PENDING }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors duration-300',
              i < pendingCount ? (full ? 'bg-rose-500' : 'bg-brand-600') : 'bg-slate-300/70',
            )}
          />
        ))}
      </div>

      <p
        className={cn(
          'mt-2.5 text-[12.5px] leading-relaxed',
          full ? 'text-rose-700' : 'text-slate-600',
        )}
      >
        {full ? (
          'Bạn đã đạt giới hạn. Huỷ bớt một yêu cầu trong mục Yêu cầu kết nối trước khi gửi yêu cầu mới.'
        ) : (
          <>
            Bạn còn <strong className="font-semibold text-slate-900">{remaining}</strong> lượt. Yêu
            cầu nào được duyệt trước sẽ là tham vấn viên chính; các yêu cầu còn lại tự động đóng.
          </>
        )}
      </p>
    </section>
  )
}
