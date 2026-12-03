"use client"

import { useMemo, useState } from "react"
import { ChevronDown, Coins, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { InventoryItem } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"
import { formatCurrency } from "./format"

/** View-only filters over the items already loaded in the browser. */
export interface ItemFilters {
  /** Match items that have ANY of these tags (case-insensitive) */
  tags: string[]
  minPrice: number | null
  maxPrice: number | null
}

export const EMPTY_FILTERS: ItemFilters = { tags: [], minPrice: null, maxPrice: null }

export function activeFilterCount(f: ItemFilters) {
  return (f.tags.length > 0 ? 1 : 0) + (f.minPrice != null || f.maxPrice != null ? 1 : 0)
}

export function applyItemFilters(items: InventoryItem[], f: ItemFilters): InventoryItem[] {
  if (activeFilterCount(f) === 0) return items
  const tags = new Set(f.tags.map((t) => t.toLowerCase()))
  return items.filter(
    (item) =>
      (tags.size === 0 || item.tags.some((t) => tags.has(t.toLowerCase()))) &&
      (f.minPrice == null || item.price >= f.minPrice) &&
      (f.maxPrice == null || item.price <= f.maxPrice)
  )
}

const trigger = "h-9 rounded-control border-border font-normal"

export function TagFilter({
  items,
  value,
  onChange,
}: {
  items: InventoryItem[]
  value: string[]
  onChange: (tags: string[]) => void
}) {
  // Every tag in the inventory, most used first (case-insensitive merge)
  const options = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>()
    for (const item of items)
      for (const tag of item.tags) {
        const key = tag.toLowerCase()
        const entry = counts.get(key)
        if (entry) entry.count++
        else counts.set(key, { label: tag, count: 1 })
      }
    return [...counts.entries()]
      .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
      .map(([key, v]) => ({ key, ...v }))
  }, [items])

  const selected = new Set(value.map((t) => t.toLowerCase()))
  const label = value.length === 0 ? "Tags" : value.length === 1 ? value[0] : `${value.length} tags`

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className={cn(trigger, value.length > 0 && "border-primary text-foreground")}>
          <Tag className="size-4 text-muted-foreground" />
          <span className="max-w-32 truncate">{label}</span>
          <ChevronDown className="size-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 w-56">
        <DropdownMenuLabel className="text-section font-normal text-muted-foreground">Items with any of</DropdownMenuLabel>
        {options.length === 0 && <p className="px-2 py-1.5 text-label text-muted-foreground">No tags yet</p>}
        {options.map((o) => (
          <DropdownMenuCheckboxItem
            key={o.key}
            checked={selected.has(o.key)}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(checked) =>
              onChange(checked ? [...value, o.label] : value.filter((t) => t.toLowerCase() !== o.key))
            }
          >
            <span className="min-w-0 flex-1 truncate">{o.label}</span>
            <span className="text-section tabular-nums text-muted-foreground">{o.count}</span>
          </DropdownMenuCheckboxItem>
        ))}
        {value.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onChange([])}>Clear tags</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const PRESETS: { label: string; min: number | null; max: number | null }[] = [
  { label: `Under ${formatCurrency(50)}`, min: null, max: 50 },
  { label: `${formatCurrency(50)} – ${formatCurrency(200)}`, min: 50, max: 200 },
  { label: `${formatCurrency(200)} – ${formatCurrency(1000)}`, min: 200, max: 1000 },
  { label: `Over ${formatCurrency(1000)}`, min: 1000, max: null },
]

export function PriceFilter({
  min,
  max,
  onChange,
}: {
  min: number | null
  max: number | null
  onChange: (min: number | null, max: number | null) => void
}) {
  const [open, setOpen] = useState(false)
  const [draftMin, setDraftMin] = useState("")
  const [draftMax, setDraftMax] = useState("")
  const active = min != null || max != null

  const label = !active
    ? "Price"
    : min != null && max != null
      ? `${formatCurrency(min)} – ${formatCurrency(max)}`
      : min != null
        ? `≥ ${formatCurrency(min)}`
        : `≤ ${formatCurrency(max!)}`

  const parse = (v: string) => (v.trim() === "" || Number.isNaN(Number(v)) ? null : Math.max(0, Number(v)))

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        if (o) {
          // Start the inputs from the applied range each time the popover opens
          setDraftMin(min?.toString() ?? "")
          setDraftMax(max?.toString() ?? "")
        }
        setOpen(o)
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="outline" className={cn(trigger, active && "border-primary text-foreground")}>
          <Coins className="size-4 text-muted-foreground" />
          <span className="max-w-40 truncate tabular-nums">{label}</span>
          <ChevronDown className="size-4 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const lo = parse(draftMin)
            const hi = parse(draftMax)
            // Swap if entered the wrong way round
            if (lo != null && hi != null && lo > hi) onChange(hi, lo)
            else onChange(lo, hi)
            setOpen(false)
          }}
          className="space-y-4"
        >
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  onChange(p.min, p.max)
                  setOpen(false)
                }}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-label tabular-nums",
                  p.min === min && p.max === max
                    ? "border-primary bg-accent-soft text-primary"
                    : "border-border text-foreground hover:bg-hover"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="price-min" className="text-label font-normal text-muted-foreground">
                Min (₪)
              </Label>
              <Input id="price-min" inputMode="decimal" placeholder="0" value={draftMin} onChange={(e) => setDraftMin(e.target.value)} className="h-9 rounded-control tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="price-max" className="text-label font-normal text-muted-foreground">
                Max (₪)
              </Label>
              <Input id="price-max" inputMode="decimal" placeholder="Any" value={draftMax} onChange={(e) => setDraftMax(e.target.value)} className="h-9 rounded-control tabular-nums" />
            </div>
          </div>
          <div className="flex justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-control"
              disabled={!active}
              onClick={() => {
                onChange(null, null)
                setOpen(false)
              }}
            >
              Clear
            </Button>
            <Button type="submit" size="sm" className="rounded-control">
              Apply
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}
