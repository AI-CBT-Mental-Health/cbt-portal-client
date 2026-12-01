import { createContext, useContext } from 'react'
import { ResponsiveContainer, Tooltip, Legend } from 'recharts'

import { cn } from '@/lib/utils'

const ChartContext = createContext({})

/** shadcn chart composition: Recharts with shared config, colors and tooltips. */
export function ChartContainer({ config, className, children, ...props }) {
  const colors = Object.fromEntries(Object.entries(config).map(([key, item]) => [`--color-${key}`, item.color]))
  return (
    <ChartContext.Provider value={config}>
      <div data-slot="chart" className={cn('min-w-0 text-xs [&_.recharts-cartesian-axis-tick_text]:fill-slate-500 [&_.recharts-cartesian-grid_line]:stroke-slate-200', className)} style={colors} {...props}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 300 }}>{children}</ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
}

export const ChartTooltip = Tooltip
export const ChartLegend = Legend

export function ChartTooltipContent({ active, payload, label, unit = '' }) {
  const config = useContext(ChartContext)
  if (!active || !payload?.length) return null
  return (
    <div className="grid min-w-36 gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-lg">
      <p className="font-medium text-slate-900">{payload[0]?.payload?.name ?? label}</p>
      {payload.map((item) => (
        <div key={item.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.payload?.fill || item.color }} />{config[item.dataKey]?.label ?? item.name}</span>
          <span className="font-semibold tabular-nums text-slate-900">{Number(item.value).toLocaleString('vi-VN')}{unit}</span>
        </div>
      ))}
    </div>
  )
}
