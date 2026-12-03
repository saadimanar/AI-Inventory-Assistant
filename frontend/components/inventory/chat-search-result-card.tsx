"use client"

import { Package } from "lucide-react"
import type { ChatSearchResultItem } from "@/lib/chat-search-types"
import type { Folder } from "@/lib/inventory-types"
import { formatCurrency } from "./format"
import { StockStatus } from "./stock-status"

export interface ChatSearchResultCardProps {
  item: ChatSearchResultItem
  folders: Folder[]
  onSelect: () => void
}

/** One search result as a compact row (used inside a bordered list). */
export function ChatSearchResultCard({ item, folders, onSelect }: ChatSearchResultCardProps) {
  const folder = folders.find((f) => f.id === item.folderId)

  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-start hover:bg-subtle"
    >
      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-nav border border-border bg-subtle">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- data URLs / user uploads
          <img src={item.imageUrl} alt="" className="size-full object-cover" crossOrigin="anonymous" />
        ) : (
          <Package className="size-4 text-muted-foreground" aria-hidden />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body text-foreground">{item.name}</span>
        <span className="flex min-w-0 items-center gap-1.5 text-label text-muted-foreground">
          {folder && <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: folder.color }} aria-hidden />}
          <span className="truncate">{[folder?.name, item.sku].filter(Boolean).join(" · ") || "No folder"}</span>
        </span>
      </span>
      <span className="hidden shrink-0 items-center gap-2 sm:flex">
        <StockStatus item={item} />
        <span className="text-label tabular-nums text-muted-foreground">
          Qty <span className="text-foreground">{item.quantity}</span>
        </span>
      </span>
      <span className="w-20 shrink-0 text-end text-body tabular-nums text-foreground">{formatCurrency(item.price)}</span>
    </button>
  )
}
