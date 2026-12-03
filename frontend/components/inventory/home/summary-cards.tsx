"use client"

import { useMemo, useState } from "react"
import { BellRing, ChevronRight, Plus, type LucideIcon } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import type { InventoryItem } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"
import { DAY_MS, formatShortDate } from "../format"

interface Stat {
  label: string
  value: number
}

interface SummaryCardProps {
  title: string
  action?: { icon: LucideIcon; label: string; onClick: () => void }
  stats: Stat[]
  footerLabel: string
  footerValue: string
  link?: { label: string; onClick: () => void }
  className?: string
}

/** Title + round action, stat row, divider, footer with a "View ›" link. */
function SummaryCard({ title, action, stats, footerLabel, footerValue, link, className }: SummaryCardProps) {
  return (
    <Card className={cn("gap-4", className)}>
      <div className="flex h-9 items-center justify-between gap-2 px-5">
        <h2 className="text-card-title text-foreground">{title}</h2>
        {action && (
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full bg-subtle hover:bg-hover"
            onClick={action.onClick}
            aria-label={action.label}
          >
            <action.icon className="size-4" />
          </Button>
        )}
      </div>
      <dl className="grid grid-cols-3 gap-3 px-5">
        {stats.map((s) => (
          <div key={s.label} className="min-w-0">
            <dt className="truncate text-label text-muted-foreground">{s.label}</dt>
            <dd className="mt-1 text-card-title tabular-nums text-foreground">{s.value}</dd>
          </div>
        ))}
      </dl>
      <div className="px-5">
        <Separator />
      </div>
      <div className="flex items-end justify-between gap-3 px-5">
        <div className="min-w-0">
          <p className="text-label text-muted-foreground">{footerLabel}</p>
          <p className="mt-1 truncate text-body text-foreground">{footerValue}</p>
        </div>
        {link && (
          <Button variant="ghost" size="sm" className="-me-2 shrink-0 rounded-control text-primary hover:text-primary" onClick={link.onClick}>
            {link.label}
            <ChevronRight className="size-4 rtl:-scale-x-100" />
          </Button>
        )}
      </div>
    </Card>
  )
}

interface SummaryCardsProps {
  items: InventoryItem[]
  lowStockItems: InventoryItem[]
  onViewLowStock: () => void
  onViewAllItems: () => void
  onSelectItem: (item: InventoryItem) => void
  onAddItem: () => void
}

export function SummaryCards({ items, lowStockItems, onViewLowStock, onViewAllItems, onSelectItem, onAddItem }: SummaryCardsProps) {
  const [now] = useState(() => Date.now())

  const low = useMemo(() => {
    const out = lowStockItems.filter((i) => i.quantity === 0).length
    // Most urgent: lowest quantity relative to its minimum
    const urgent = [...lowStockItems].sort(
      (a, b) => a.quantity / Math.max(a.minQuantity, 1) - b.quantity / Math.max(b.minQuantity, 1)
    )[0]
    const belowMinUnits = lowStockItems.reduce((sum, i) => sum + Math.max(i.minQuantity - i.quantity, 0), 0)
    return { out, urgent, belowMinUnits }
  }, [lowStockItems])

  const recent = useMemo(() => {
    const age = (i: InventoryItem) => now - i.createdAt.getTime()
    const latest = [...items].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]
    return {
      week: items.filter((i) => age(i) <= 7 * DAY_MS).length,
      month: items.filter((i) => age(i) <= 30 * DAY_MS).length,
      quarter: items.filter((i) => age(i) <= 90 * DAY_MS).length,
      latest,
    }
  }, [items, now])

  const missing = useMemo(() => {
    const noImage = items.filter((i) => !i.imageUrl)
    const noPrice = items.filter((i) => !i.price)
    const noSku = items.filter((i) => !i.sku.trim())
    const incomplete = items.filter((i) => !i.imageUrl || !i.price || !i.sku.trim())
    return { noImage: noImage.length, noPrice: noPrice.length, noSku: noSku.length, incomplete }
  }, [items])

  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <SummaryCard
        title="Low stock"
        action={{ icon: BellRing, label: "View low stock", onClick: onViewLowStock }}
        stats={[
          { label: "Low", value: lowStockItems.length },
          { label: "Out of stock", value: low.out },
          { label: "Units short", value: low.belowMinUnits },
        ]}
        footerLabel={low.urgent ? "Most urgent" : "Status"}
        footerValue={low.urgent ? `${low.urgent.name} · ${low.urgent.quantity} of ${low.urgent.minQuantity}` : "All stocked up"}
        link={lowStockItems.length > 0 ? { label: "View", onClick: onViewLowStock } : undefined}
      />
      <SummaryCard
        title="Recently added"
        action={{ icon: Plus, label: "Add item", onClick: onAddItem }}
        stats={[
          { label: "7 days", value: recent.week },
          { label: "30 days", value: recent.month },
          { label: "90 days", value: recent.quarter },
        ]}
        footerLabel="Latest"
        footerValue={recent.latest ? `${recent.latest.name} · ${formatShortDate(recent.latest.createdAt)}` : "Nothing added yet"}
        link={recent.latest ? { label: "View", onClick: onViewAllItems } : undefined}
      />
      <SummaryCard
        title="Missing info"
        className="sm:col-span-2 xl:col-span-1"
        stats={[
          { label: "No image", value: missing.noImage },
          { label: "No price", value: missing.noPrice },
          { label: "No SKU", value: missing.noSku },
        ]}
        footerLabel={missing.incomplete.length > 0 ? "To complete" : "Status"}
        footerValue={
          missing.incomplete.length > 0
            ? `${missing.incomplete.length} ${missing.incomplete.length === 1 ? "item" : "items"}`
            : "Every item is complete"
        }
        link={
          missing.incomplete.length > 0
            ? { label: "Review", onClick: () => onSelectItem(missing.incomplete[0]) }
            : undefined
        }
      />
    </div>
  )
}
