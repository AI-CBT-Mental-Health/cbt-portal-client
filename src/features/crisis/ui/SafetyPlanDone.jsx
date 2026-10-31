import { Check } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'

/** Step 3 of the crisis page: saved confirmation and the "I am safe" gate. */
export function SafetyPlanDone({ confirmSafe, onConfirmChange, onContinue }) {
  return (
    <div className="space-y-6">
      <section className="cbt-surface ed-rise p-6 text-center sm:p-8">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <Check className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.025em] text-slate-900">
          Đã lưu Safety Plan
        </h2>
        <p className="mx-auto mt-3 max-w-md text-pretty text-[17px] leading-snug text-slate-600">
          Kế hoạch nằm trong tài khoản của bạn. Khi khủng hoảng đến, hãy làm theo sáu phần theo đúng
          thứ tự.
        </p>
      </section>

      <p className="rounded-2xl bg-amber-50 px-5 py-4 text-[15px] leading-relaxed text-amber-900">
        <strong className="font-semibold">Quan trọng:</strong> Brief CBT không phù hợp khi bạn đang
        khủng hoảng cấp. Hãy liên hệ đường dây nóng trước. Khi đã ổn định, bạn có thể quay lại để
        tiếp tục trị liệu.
      </p>

      <label
        htmlFor="confirm-safe"
        className="cbt-surface flex cursor-pointer items-start gap-3 p-5"
      >
        <Checkbox
          id="confirm-safe"
          checked={confirmSafe}
          onCheckedChange={(v) => onConfirmChange(v === true)}
          className="mt-0.5 size-6 rounded-full"
        />
        <span className="text-[17px] leading-snug text-slate-900">
          Tôi xác nhận đã nhận hỗ trợ từ đường dây nóng hoặc người thân và đang an toàn.
        </span>
      </label>

      <Button
        variant="brand"
        size="lg"
        onClick={onContinue}
        disabled={!confirmSafe}
        className="w-full rounded-full text-[17px]"
      >
        Tiếp tục sử dụng portal
      </Button>
    </div>
  )
}
