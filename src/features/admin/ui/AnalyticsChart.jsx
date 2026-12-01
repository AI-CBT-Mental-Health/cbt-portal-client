import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis, LabelList } from 'recharts'

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
} from '@/components/ui/chart'

const PALETTE = ['#059669', '#84cc16', '#d97706', '#ea580c', '#dc2626']

/** Real API values, with a text data table available to keyboard and screen-reader users. */
export function AnalyticsChart({
  data,
  label,
  series = [{ key: 'value', label: 'Số lượng', color: '#2563eb' }],
  trend = false,
  percent = false,
  severity = false,
}) {
  const config = Object.fromEntries(series.map((s) => [s.key, { label: s.label, color: s.color }]))
  const chartData = data.map((item, index) => ({
    ...item,
    fill: item.fill || (severity ? PALETTE[index % PALETTE.length] : series[0].color),
  }))
  const Chart = trend ? AreaChart : BarChart
  return (
    <div className="cbt-surface min-w-0 space-y-3 p-4 sm:p-5">
      <ChartContainer config={config} className="h-80 w-full" aria-label={label}>
        <Chart
          accessibilityLayer
          data={chartData}
          margin={{ top: 24, right: 16, bottom: 8, left: 0 }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tickMargin={12}
            minTickGap={12}
            tickFormatter={(name) => (name.length > 18 ? `${name.slice(0, 16)}…` : name)}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={44}
            allowDecimals={percent}
            domain={percent ? [0, 100] : [0, 'auto']}
            tickFormatter={(value) => (percent ? `${value}%` : value)}
          />
          <ChartTooltip content={<ChartTooltipContent unit={percent ? '%' : ''} />} />
          {series.length > 1 && <ChartLegend formatter={(key) => config[key]?.label ?? key} />}
          {series.map((s) =>
            trend ? (
              <Area
                key={s.key}
                dataKey={s.key}
                name={s.key}
                type="monotone"
                stroke={`var(--color-${s.key})`}
                fill={`var(--color-${s.key})`}
                fillOpacity={0.15}
                strokeWidth={2}
                isAnimationActive={false}
              />
            ) : (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.key}
                fill={`var(--color-${s.key})`}
                radius={[5, 5, 0, 0]}
                maxBarSize={56}
                isAnimationActive={false}
              >
                {series.length === 1 && (
                  <LabelList
                    dataKey={s.key}
                    position="top"
                    className="fill-slate-700"
                    formatter={(value) => (percent ? `${value}%` : value)}
                  />
                )}
              </Bar>
            ),
          )}
        </Chart>
      </ChartContainer>
      <details className="text-xs text-slate-500">
        <summary className="cursor-pointer py-2 font-medium">Xem số liệu chi tiết</summary>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <caption className="sr-only">{label}</caption>
            <thead>
              <tr>
                <th className="p-2">Nhóm</th>
                {series.map((s) => (
                  <th key={s.key} className="p-2">
                    {s.label}
                    {percent ? ' (%)' : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, index) => (
                <tr key={index} className="border-t border-slate-100">
                  <th className="p-2 font-medium">{row.name}</th>
                  {series.map((s) => (
                    <td key={s.key} className="p-2 tabular-nums">
                      {row[s.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
