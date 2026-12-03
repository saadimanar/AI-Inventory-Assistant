"use client"

import { useId, useMemo, useState } from "react"
import { Area, AreaChart, XAxis, YAxis } from "recharts"
import { ArrowUpRight, ChevronDown, LineChart, Package, Plus, Table2 } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { InventoryItem } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"
import { DAY_MS, formatCurrency, formatLongDate, formatShortDate, itemValue, startOfDay } from "../format"

type Range = "30d" | "90d" | "12m" | "all"
const RANGES: Record<Range, string> = {
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "12m": "Last 12 months",
  all: "All time",
}

const chartConfig = { value: { label: "Inventory value", color: "var(--color-primary)" } } satisfies ChartConfig

interface Point {
  date: number
  value: number
  added: number
}

/**
 * Inventory value by date added: current quantity × price, accumulated by each
 * item's createdAt. The data model has no stock history, so this is not a ledger.
 */
function buildSeries(items: InventoryItem[], range: Range, now: number): { points: Point[]; before: number } {
  const today = startOfDay(now).getTime()
  const sorted = [...items].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
  const earliest = sorted.length ? startOfDay(sorted[0].createdAt).getTime() : today

  const days = range === "30d" ? 30 : range === "90d" ? 90 : range === "12m" ? 365 : Math.max(1, (today - earliest) / DAY_MS)
  const start = today - days * DAY_MS
  const step = days > 120 ? 7 * DAY_MS : DAY_MS

  let i = 0
  let running = 0
  while (i < sorted.length && sorted[i].createdAt.getTime() < start) running += itemValue(sorted[i++])
  const before = running

  const points: Point[] = []
  for (let t = start; t <= today; t += step) {
    const end = t + step
    let added = 0
    while (i < sorted.length && sorted[i].createdAt.getTime() < end) added += itemValue(sorted[i++])
    running += added
    points.push({ date: t, value: running, added })
  }
  return { points, before }
}

interface ValueCardProps {
  items: InventoryItem[]
  onAddItem: () => void
  className?: string
}

export function ValueCard({ items, onAddItem, className }: ValueCardProps) {
  const [range, setRange] = useState<Range>("30d")
  const [view, setView] = useState<"chart" | "table">("chart")
  const [now] = useState(() => Date.now())
  const gradientId = useId().replace(/:/g, "")

  const total = useMemo(() => items.reduce((sum, i) => sum + itemValue(i), 0), [items])
  const { points, before } = useMemo(() => buildSeries(items, range, now), [items, range, now])
  const addedInRange = (points.at(-1)?.value ?? before) - before
  const tableRows = useMemo(() => points.filter((p) => p.added > 0).reverse(), [points])

  return (
    <Card className={cn("gap-0 overflow-hidden pb-0", className)}>
      <div className="flex items-start justify-between gap-4 px-5">
        <div className="min-w-0">
          <h2 className="text-card-title text-foreground">Inventory value</h2>
          <p className="mt-1 text-value font-medium text-foreground">{formatCurrency(total)}</p>
        </div>
        <div role="group" aria-label="Show as" className="flex shrink-0 rounded-control border border-border p-0.5">
          {(
            [
              ["chart", LineChart, "Chart view"],
              ["table", Table2, "Table view"],
            ] as const
          ).map(([key, Icon, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              aria-label={label}
              onClick={() => setView(key)}
              className={cn(
                "flex size-8 items-center justify-center rounded-nav",
                view === key ? "bg-hover text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="-ms-2 rounded-control text-body font-normal text-foreground">
              {RANGES[range]}
              <ChevronDown className="size-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuRadioGroup value={range} onValueChange={(v) => setRange(v as Range)}>
              {(Object.keys(RANGES) as Range[]).map((r) => (
                <DropdownMenuRadioItem key={r} value={r}>
                  {RANGES[r]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        {items.length > 0 && (
          <p className="flex items-center gap-1 text-body text-foreground">
            <ArrowUpRight className="size-4 text-success" aria-hidden />
            <span className="sr-only">Up</span>
            {formatCurrency(addedInRange)}
            <span className="text-muted-foreground">added</span>
          </p>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex h-56 flex-col items-center justify-center gap-2 px-5 text-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-accent-soft">
            <Package className="size-4 text-primary" />
          </span>
          <p className="text-body text-foreground">No items yet</p>
          <p className="text-label text-muted-foreground">Add items to see your inventory value over time.</p>
          <Button size="sm" className="mt-1 rounded-full" onClick={onAddItem}>
            <Plus className="size-4" />
            Add item
          </Button>
        </div>
      ) : view === "chart" ? (
        <ChartContainer config={chartConfig} className="mt-4 h-56" aria-label={`Inventory value, ${RANGES[range].toLowerCase()}`} role="img">
          <AreaChart data={points} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-value)" stopOpacity={0.12} />
                <stop offset="100%" stopColor="var(--color-value)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              tickFormatter={(d) => formatShortDate(d)}
              axisLine={false}
              tickLine={false}
              tickMargin={8}
              minTickGap={48}
              padding={{ left: 24, right: 24 }}
              height={32}
            />
            <YAxis hide domain={[0, (max: number) => max * 1.1]} />
            <ChartTooltip
              cursor={{ stroke: "var(--color-border)", strokeWidth: 1 }}
              content={<ChartTooltipContent formatValue={formatCurrency} formatLabel={(d) => formatLongDate(Number(d))} />}
            />
            <Area
              dataKey="value"
              type="monotone"
              stroke="var(--color-value)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={`url(#${gradientId})`}
              activeDot={{ r: 4, fill: "var(--color-value)", stroke: "var(--color-card)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      ) : (
        <div className="mt-4 h-56 overflow-y-auto border-t border-border">
          <table className="w-full text-body">
            <caption className="sr-only">Value added per {points.length > 120 ? "week" : "day"}, {RANGES[range].toLowerCase()}</caption>
            <thead className="sticky top-0 bg-card text-label text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-2 text-start font-normal">Date added</th>
                <th scope="col" className="px-5 py-2 text-end font-normal">Added</th>
                <th scope="col" className="px-5 py-2 text-end font-normal">Running value</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {tableRows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-muted-foreground">
                    No items were added in this period.
                  </td>
                </tr>
              ) : (
                tableRows.map((p) => (
                  <tr key={p.date} className="border-t border-border">
                    <td className="px-5 py-2">{formatLongDate(p.date)}</td>
                    <td className="px-5 py-2 text-end">{formatCurrency(p.added)}</td>
                    <td className="px-5 py-2 text-end text-muted-foreground">{formatCurrency(p.value)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
      <p className="border-t border-border px-5 py-2.5 text-label text-muted-foreground">
        By date added, at current quantity and price.
      </p>
    </Card>
  )
}
