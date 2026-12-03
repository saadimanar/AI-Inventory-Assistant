import { AlertTriangle, CircleSlash } from "lucide-react"
import { cn } from "@/lib/utils"

export type StockLevel = "ok" | "low" | "out"

export function stockLevel(item: { quantity: number; minQuantity: number }): StockLevel {
  if (item.quantity <= 0) return "out"
  if (item.quantity <= item.minQuantity) return "low"
  return "ok"
}

/**
 * Calm stock status: coloured icon + label in the text colour (status colours
 * fail 4.5:1 as small text, so they never carry the words). Renders nothing when OK.
 */
export function StockStatus({
  item,
  className,
}: {
  item: { quantity: number; minQuantity: number }
  className?: string
}) {
  const level = stockLevel(item)
  if (level === "ok") return null
  const Icon = level === "out" ? CircleSlash : AlertTriangle
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-section text-foreground",
        className
      )}
    >
      <Icon className={cn("size-3.5", level === "out" ? "text-destructive" : "text-warning")} aria-hidden />
      {level === "out" ? "Out of stock" : "Low stock"}
    </span>
  )
}
