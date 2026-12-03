"use client"

import { MoreHorizontal, Package, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { InventoryItem, ViewMode, Folder } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"
import { formatCurrency } from "./format"
import { StockStatus, stockLevel } from "./stock-status"

export interface ItemGridEmptyState {
  title: string
  hint: string
  action?: { label: string; onClick: () => void }
}

interface ItemGridProps {
  items: InventoryItem[]
  folders: Folder[]
  viewMode: ViewMode
  onSelectItem: (item: InventoryItem) => void
  onEditItem: (item: InventoryItem) => void
  onDeleteItem: (item: InventoryItem) => void
  /** Item currently open in the detail panel */
  selectedItemId?: string | null
  emptyState?: ItemGridEmptyState
}

const DEFAULT_EMPTY: ItemGridEmptyState = {
  title: "No items yet",
  hint: "Add your first item to start tracking stock.",
}

export function ItemGrid({
  items,
  folders,
  viewMode,
  onSelectItem,
  onEditItem,
  onDeleteItem,
  selectedItemId,
  emptyState = DEFAULT_EMPTY,
}: ItemGridProps) {
  const folderOf = (item: InventoryItem) => folders.find((f) => f.id === item.folderId)

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-card border border-border px-6 py-16 text-center">
        <span className="flex size-10 items-center justify-center rounded-full bg-accent-soft">
          <Package className="size-4 text-primary" />
        </span>
        <h3 className="mt-1 text-card-title font-medium text-foreground">{emptyState.title}</h3>
        <p className="max-w-sm text-label text-muted-foreground">{emptyState.hint}</p>
        {emptyState.action && (
          <Button variant="outline" size="sm" className="mt-2 rounded-full" onClick={emptyState.action.onClick}>
            {emptyState.action.label}
          </Button>
        )}
      </div>
    )
  }

  const actions = (item: InventoryItem, className?: string) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className={cn("size-8 rounded-full", className)} aria-label={`Actions for ${item.name}`}>
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onEditItem(item)}>
          <Pencil className="size-4" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={() => onDeleteItem(item)}>
          <Trash2 className="size-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  if (viewMode === "list") {
    return (
      <div className="overflow-hidden rounded-card border border-border">
        <table className="w-full table-fixed text-body">
          <caption className="sr-only">Items</caption>
          <thead className="border-b border-border bg-subtle text-label text-muted-foreground">
            <tr className="h-10">
              <th scope="col" className="px-4 text-start font-normal">Item</th>
              <th scope="col" className="hidden w-32 px-4 text-start font-normal md:table-cell">SKU</th>
              <th scope="col" className="hidden w-40 px-4 text-start font-normal lg:table-cell">Folder</th>
              <th scope="col" className="w-20 px-4 text-end font-normal sm:w-40">Qty</th>
              <th scope="col" className="hidden w-28 px-4 text-end font-normal sm:table-cell">Price</th>
              <th scope="col" className="w-14 px-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const folder = folderOf(item)
              const selected = item.id === selectedItemId
              return (
                <tr
                  key={item.id}
                  // Mouse convenience; keyboard users use the name button
                  onClick={() => onSelectItem(item)}
                  className={cn(
                    "h-11 cursor-pointer border-b border-border last:border-b-0",
                    selected ? "bg-hover" : "hover:bg-subtle"
                  )}
                >
                  <td className="px-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <Thumb item={item} className="size-8 rounded-nav" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectItem(item)
                        }}
                        aria-current={selected || undefined}
                        className="min-w-0 truncate rounded-nav text-start text-foreground"
                      >
                        {item.name}
                      </button>
                    </div>
                  </td>
                  <td className="hidden truncate px-4 text-label text-muted-foreground md:table-cell">{item.sku || "—"}</td>
                  <td className="hidden px-4 lg:table-cell">
                    {folder ? (
                      <span className="flex min-w-0 items-center gap-2 text-label text-muted-foreground">
                        <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: folder.color }} aria-hidden />
                        <span className="truncate">{folder.name}</span>
                      </span>
                    ) : (
                      <span className="text-label text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4">
                    <span className="flex items-center justify-end gap-2">
                      <StockStatus item={item} className="hidden sm:inline-flex" />
                      <QtyIcon item={item} className="sm:hidden" />
                      <span className="tabular-nums text-foreground">{item.quantity}</span>
                    </span>
                  </td>
                  <td className="hidden px-4 text-end tabular-nums text-foreground sm:table-cell">{formatCurrency(item.price)}</td>
                  <td className="px-2 text-end" onClick={(e) => e.stopPropagation()}>
                    {actions(item)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-4 sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] sm:gap-5">
      {items.map((item) => {
        const folder = folderOf(item)
        const selected = item.id === selectedItemId
        return (
          <li
            key={item.id}
            className={cn(
              "group/item @container relative flex min-w-0 flex-col overflow-hidden rounded-card border bg-card",
              selected ? "border-primary" : "border-border hover:bg-subtle"
            )}
          >
            {/* Whole card opens the item (stretched button); the menu sits above it */}
            <button
              type="button"
              onClick={() => onSelectItem(item)}
              aria-current={selected || undefined}
              aria-label={`Open ${item.name}`}
              className="absolute inset-0 z-0 rounded-card"
            />
            <Thumb item={item} className="aspect-[4/3] w-full border-b border-border" iconClassName="size-6" />
            <div className="pointer-events-none flex flex-1 flex-col gap-2 p-3 sm:p-4">
              <div className="flex flex-col gap-0.5 @3xs:flex-row @3xs:items-start @3xs:justify-between @3xs:gap-2">
                <h3 className="min-w-0 truncate text-body font-medium text-foreground">{item.name}</h3>
                <span className="shrink-0 text-body font-medium tabular-nums text-foreground">{formatCurrency(item.price)}</span>
              </div>
              <p className="flex min-w-0 items-center gap-1.5 text-label text-muted-foreground">
                {folder && <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: folder.color }} aria-hidden />}
                <span className="truncate">{[folder?.name, item.sku].filter(Boolean).join(" · ") || "No folder"}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-label tabular-nums text-muted-foreground">
                  Qty <span className="text-foreground">{item.quantity}</span>
                </span>
                <StockStatus item={item} />
              </div>
              {item.tags.length > 0 && (
                <div className="mt-auto flex flex-wrap gap-1 pt-1">
                  {item.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="rounded-full bg-subtle px-2 py-0.5 text-section text-muted-foreground">
                      {tag}
                    </span>
                  ))}
                  {item.tags.length > 3 && (
                    <span className="rounded-full bg-subtle px-2 py-0.5 text-section tabular-nums text-muted-foreground">
                      +{item.tags.length - 3}
                    </span>
                  )}
                </div>
              )}
            </div>
            {actions(
              item,
              "absolute end-2 top-2 z-10 bg-background/90 hover:bg-background lg:opacity-0 lg:group-hover/item:opacity-100 lg:group-focus-within/item:opacity-100 lg:data-[state=open]:opacity-100"
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Thumb({ item, className, iconClassName }: { item: InventoryItem; className?: string; iconClassName?: string }) {
  return (
    <span className={cn("flex shrink-0 items-center justify-center overflow-hidden bg-subtle", className)}>
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- data URLs / user uploads
        <img src={item.imageUrl} alt="" className="size-full object-cover" crossOrigin="anonymous" />
      ) : (
        <Package className={cn("size-4 text-muted-foreground", iconClassName)} aria-hidden />
      )}
    </span>
  )
}

/** Compact status for narrow table cells: icon only, with an accessible label. */
function QtyIcon({ item, className }: { item: InventoryItem; className?: string }) {
  const level = stockLevel(item)
  if (level === "ok") return null
  return (
    <span className={cn("size-2 rounded-full", level === "out" ? "bg-destructive" : "bg-warning", className)} role="img" aria-label={level === "out" ? "Out of stock" : "Low stock"} />
  )
}
