"use client"

import { AlertTriangle, CircleSlash, Package, Pencil, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { InventoryItem, Folder } from "@/lib/inventory-types"
import { formatCurrency, formatLongDate } from "./format"
import { stockLevel } from "./stock-status"

interface ItemDetailPanelProps {
  item: InventoryItem
  folder: Folder | undefined
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
}

const units = (n: number) => `${n} ${n === 1 ? "unit" : "units"}`

/**
 * Item detail: one column in the side panel, two columns when the panel is
 * at least 32rem wide (container query), e.g. full width on tablets.
 */
export function ItemDetailPanel({ item, folder, onClose, onEdit, onDelete }: ItemDetailPanelProps) {
  const level = stockLevel(item)

  const details: { label: string; value: React.ReactNode }[] = [
    { label: "SKU", value: item.sku || <span className="text-muted-foreground">Not set</span> },
    { label: "Quantity", value: units(item.quantity) },
    { label: "Minimum", value: units(item.minQuantity) },
    { label: "Total value", value: formatCurrency(item.quantity * item.price) },
    {
      label: "Folder",
      value: folder ? (
        <span className="inline-flex min-w-0 items-center gap-2">
          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: folder.color }} aria-hidden />
          <span className="truncate">{folder.name}</span>
        </span>
      ) : (
        <span className="text-muted-foreground">No folder</span>
      ),
    },
    { label: "Added", value: formatLongDate(item.createdAt) },
    { label: "Updated", value: formatLongDate(item.updatedAt) },
  ]

  return (
    <section
      aria-labelledby="item-detail-title"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose()
      }}
      className="@container flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-card lg:max-h-[calc(100dvh-var(--topbar-height)-2rem)]"
    >
      {/* Header: actions stay visible without scrolling */}
      <div className="flex h-14 shrink-0 items-center gap-1 border-b border-border px-5">
        <p className="me-auto text-section text-muted-foreground">Item details</p>
        <Button size="sm" onClick={onEdit} className="rounded-control">
          <Pencil className="size-4" />
          Edit
        </Button>
        <Button variant="ghost" size="icon" className="rounded-full" onClick={onDelete} aria-label={`Delete ${item.name}`}>
          <Trash2 className="size-4" />
        </Button>
        <Button variant="ghost" size="icon" className="-me-2 rounded-full" onClick={onClose} aria-label="Close details">
          <X className="size-4" />
        </Button>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <div className="grid gap-5 @lg:grid-cols-2">
          <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-card border border-border bg-subtle">
            {item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- data URLs / user uploads
              <img src={item.imageUrl} alt={item.name} className="size-full object-cover" crossOrigin="anonymous" />
            ) : (
              <Package className="size-8 text-muted-foreground" aria-hidden />
            )}
          </div>

          <div className="min-w-0 space-y-4">
            <div>
              <h2 id="item-detail-title" className="break-words text-title font-normal text-foreground">
                {item.name}
              </h2>
              <p className="mt-1 text-value-sm font-medium text-foreground">{formatCurrency(item.price)}</p>
            </div>

            {level !== "ok" && (
              <div className="flex items-start gap-3 rounded-card border border-border bg-subtle p-3" role="status">
                {level === "out" ? (
                  <CircleSlash className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                ) : (
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                )}
                <p className="text-body text-foreground">
                  {level === "out" ? "Out of stock" : `Low stock: ${units(item.quantity)} left`}
                  <span className="text-muted-foreground"> · minimum {item.minQuantity}</span>
                </p>
              </div>
            )}

            <div>
              <h3 className="mb-1 text-section text-muted-foreground">Details</h3>
              <dl>
                {details.map((d) => (
                  <div key={d.label} className="flex min-h-10 items-center justify-between gap-4 border-b border-border last:border-b-0">
                    <dt className="shrink-0 text-label text-muted-foreground">{d.label}</dt>
                    <dd className="min-w-0 truncate text-end text-body tabular-nums text-foreground">{d.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {(item.description || item.tags.length > 0) && (
            <div className="space-y-5 @lg:col-span-2">
              {item.description && (
                <div>
                  <h3 className="mb-1.5 text-section text-muted-foreground">Description</h3>
                  <p className="whitespace-pre-wrap break-words text-body text-foreground">{item.description}</p>
                </div>
              )}
              {item.tags.length > 0 && (
                <div>
                  <h3 className="mb-2 text-section text-muted-foreground">Tags</h3>
                  <ul className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <li key={tag} className="rounded-full bg-subtle px-2.5 py-0.5 text-label text-muted-foreground">
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
