"use client"

import { FolderPlus, Plus, SlidersHorizontal, Sparkles, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { InventoryStats, InventoryItem, Folder } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"
import { useShell } from "./app-shell"
import { ValueCard } from "./home/value-card"
import { FoldersCard } from "./home/folders-card"
import { SummaryCards } from "./home/summary-cards"
import { ActivityCard } from "./home/activity-card"
import { firstName } from "./home/format"

interface DashboardProps {
  stats: InventoryStats
  lowStockItems: InventoryItem[]
  recentItems: InventoryItem[]
  items: InventoryItem[]
  folders: Folder[]
  userDisplayName: string
  onViewLowStock: () => void
  onViewAllItems: () => void
  onSelectItem: (item: InventoryItem) => void
  /** When set, dashboard is filtered to these folders; used to show the filter label. */
  selectedFolderIds?: string[] | null
  /** All folders (for resolving names when showing selected). */
  allFolders?: Folder[]
  onAddItem: () => void
  onAddFolder: () => void
  onSelectFolder: (folderId: string) => void
  /** Opens the "choose dashboard folders" drawer */
  onChooseFolders: () => void
}

const pill =
  "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-body font-medium disabled:cursor-default disabled:opacity-50"

export function Dashboard({
  lowStockItems,
  items,
  folders,
  userDisplayName,
  onViewLowStock,
  onViewAllItems,
  onSelectItem,
  selectedFolderIds = null,
  allFolders = [],
  onAddItem,
  onAddFolder,
  onSelectFolder,
  onChooseFolders,
}: DashboardProps) {
  const { openSearch } = useShell()
  const filtered = selectedFolderIds != null && selectedFolderIds.length > 0
  const filterLabel = !filtered
    ? "All folders"
    : selectedFolderIds.length === 1
      ? (allFolders.find((f) => f.id === selectedFolderIds[0])?.name ?? "1 folder")
      : `${selectedFolderIds.length} folders`

  return (
    <div className="min-w-0 space-y-6 pt-4 lg:pt-6">
      {/* Welcome + quick actions */}
      <section className="space-y-5">
        <h1 className="text-title font-normal text-foreground">Welcome, {firstName(userDisplayName)}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onAddItem} className={cn(pill, "bg-primary text-primary-foreground hover:bg-primary/90")}>
            <Plus className="size-4" />
            Add item
          </button>
          <button type="button" onClick={onAddFolder} className={cn(pill, "bg-hover text-foreground hover:bg-border")}>
            <FolderPlus className="size-4" />
            New folder
          </button>
          <Tooltip>
            <TooltipTrigger asChild>
              {/* span wrapper: disabled buttons don't fire pointer events for the tooltip */}
              <span tabIndex={0} className="rounded-full">
                <button type="button" disabled className={cn(pill, "pointer-events-none bg-hover text-foreground")}>
                  <Upload className="size-4" />
                  Import CSV
                </button>
              </span>
            </TooltipTrigger>
            <TooltipContent>Coming soon</TooltipContent>
          </Tooltip>
          <button type="button" onClick={openSearch} className={cn(pill, "bg-hover text-foreground hover:bg-border")}>
            <Sparkles className="size-4" />
            Ask AI
          </button>
          <Button
            variant="ghost"
            className="ms-auto rounded-full font-normal text-muted-foreground"
            onClick={onChooseFolders}
            aria-label={`Dashboard folders: ${filterLabel}. Change`}
          >
            <SlidersHorizontal className="size-4" />
            <span className={cn("max-w-48 truncate", filtered && "text-foreground")}>{filterLabel}</span>
          </Button>
        </div>
      </section>

      {/* Hero metric + folders */}
      <div className="grid gap-5 xl:grid-cols-3">
        <ValueCard items={items} onAddItem={onAddItem} className="xl:col-span-2" />
        <FoldersCard
          folders={folders}
          items={items}
          onSelectFolder={onSelectFolder}
          onAddFolder={onAddFolder}
          onChooseFolders={onChooseFolders}
        />
      </div>

      <SummaryCards
        items={items}
        lowStockItems={lowStockItems}
        onViewLowStock={onViewLowStock}
        onViewAllItems={onViewAllItems}
        onSelectItem={onSelectItem}
        onAddItem={onAddItem}
      />

      <ActivityCard items={items} folders={folders} userDisplayName={userDisplayName} />
    </div>
  )
}
