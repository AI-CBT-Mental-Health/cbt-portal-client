import { MapPin, Phone } from 'lucide-react'
import { useState } from 'react'

import { sortHotlines } from '../domain/safetyPlan'

import { HotlineList, PrimaryHotline } from './PrimaryHotline'

const FIELD_CLASS =
  'min-h-12 w-full bg-transparent px-1 text-[17px] text-slate-900 placeholder:text-slate-400 focus:outline-none'

/** Step 1 of the crisis page: the primary hotline is the only hero. */
export function HotlineStep({ hotlines, isLoading, plan, onPlanChange, onContinue }) {
  const [location, setLocation] = useState(plan.location)
  const [emergencyContact, setEmergencyContact] = useState(plan.emergencyContact)
  // `sortHotlines` puts 115 and 111 first before the split: a crisis screen
  // that hides the life-saving numbers is unsafe.
  const sorted = sortHotlines(hotlines)

  return (
    <div className="space-y-8">
      <PrimaryHotline hotline={sorted[0] ?? null} isLoading={isLoading} />
      <HotlineList hotlines={sorted.slice(1)} />

      <section aria-labelledby="emergency-info-title" className="space-y-2">
        <div className="px-1">
          <h2
            id="emergency-info-title"
            className="text-xl font-bold tracking-[-0.01em] text-slate-900"
          >
            Thông tin khẩn cấp của bạn
          </h2>
          <p className="text-sm text-slate-600">Giúp chúng tôi hỗ trợ đúng nơi nếu cần.</p>
        </div>

        <div className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden">
          <label htmlFor="location" className="flex items-center gap-3 px-5">
            <MapPin className="h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
            <span className="sr-only">Vị trí hiện tại</span>
            <input
              id="location"
              placeholder="Vị trí hiện tại, ví dụ: Quận 1, TP.HCM"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value)
                onPlanChange({ location: e.target.value })
              }}
              className={FIELD_CLASS}
            />
          </label>
          <label htmlFor="emergency" className="flex items-center gap-3 px-5">
            <Phone className="h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
            <span className="sr-only">Số khẩn cấp của người thân</span>
            <input
              id="emergency"
              inputMode="tel"
              placeholder="Số điện thoại người thân: 09xx xxx xxx"
              value={emergencyContact}
              onChange={(e) => {
                setEmergencyContact(e.target.value)
                onPlanChange({ emergencyContact: e.target.value })
              }}
              className={FIELD_CLASS}
            />
          </label>
        </div>
      </section>

      <button
        type="button"
        onClick={onContinue}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand-600 px-6 text-[17px] font-semibold text-white transition-transform duration-100 active:scale-[0.98]"
      >
        Tiếp tục: tạo Safety Plan
      </button>
    </div>
  )
}
