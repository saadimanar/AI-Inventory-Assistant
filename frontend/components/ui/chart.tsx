"use client"

import * as React from "react"
import * as RechartsPrimitive from "recharts"

import { cn } from "@/lib/utils"

/** Series config: key → label + colour (a CSS colour or token, e.g. "var(--color-primary)") */
export type ChartConfig = Record<string, { label: string; color: string }>

/**
 * Responsive chart frame. Exposes each series colour as --color-<key> so marks can
 * use `stroke="var(--color-value)"`. Axis/tooltip styling comes from tokens.
 */
function ChartContainer({
  config,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"]
}) {
  const style = Object.fromEntries(
    Object.entries(config).map(([key, { color }]) => [`--color-${key}`, color])
  ) as React.CSSProperties

  return (
    <div
      data-slot="chart"
      style={style}
      className={cn(
        "w-full text-section",
        "[&_.recharts-cartesian-axis-tick_text]:fill-faint [&_.recharts-surface]:outline-hidden",
        className
      )}
      {...props}
    >
      <RechartsPrimitive.ResponsiveContainer>{children}</RechartsPrimitive.ResponsiveContainer>
    </div>
  )
}

const ChartTooltip = RechartsPrimitive.Tooltip

/** Tooltip body: value leads (strong), label follows (muted), short line key. */
function ChartTooltipContent({
  active,
  payload,
  label,
  formatValue = (v) => String(v),
  formatLabel = (l) => String(l),
}: {
  active?: boolean
  payload?: Array<{ value?: number | string; color?: string; dataKey?: string | number }>
  label?: string | number
  formatValue?: (value: number) => string
  formatLabel?: (label: string | number) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-32 rounded-nav border border-border bg-popover px-3 py-2 shadow-popover">
      {payload.map((entry) => (
        <div key={String(entry.dataKey)} className="flex items-center gap-2">
          <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} aria-hidden />
          <span className="text-body font-medium tabular-nums text-foreground">
            {formatValue(Number(entry.value))}
          </span>
        </div>
      ))}
      {label != null && <p className="mt-0.5 text-label text-muted-foreground">{formatLabel(label)}</p>}
    </div>
  )
}

export { ChartContainer, ChartTooltip, ChartTooltipContent }
