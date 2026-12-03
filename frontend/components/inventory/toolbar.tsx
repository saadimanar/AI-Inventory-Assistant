"use client"

import { ArrowDownUp, ChevronDown, Folder as FolderIcon, LayoutGrid, List, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Folder, ViewMode, SortField, SortDirection } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"

export interface ToolbarProps {
  title: string
  subtitle?: string
  /** Optional controls, shown in a row under the title */
  children?: React.ReactNode
}

/** Page header: title (24/400) + muted subtitle, optional toolbar row below. */
export function Toolbar({ title, subtitle, children }: ToolbarProps) {
  return (
    <header className="flex min-w-0 flex-col gap-5 pb-5 pt-4 lg:pt-6">
      <div className="min-w-0">
        <h1 className="truncate text-title font-normal text-foreground">{title}</h1>
        {subtitle != null && subtitle !== "" && (
          <p className="mt-1 truncate text-label text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {children != null && <div className="flex min-w-0 flex-wrap items-center gap-2">{children}</div>}
    </header>
  )
}

const SORT_LABELS: Record<SortField, string> = {
  name: "Name",
  quantity: "Quantity",
  price: "Price",
  updatedAt: "Last updated",
}

const ALL_FOLDERS = "__all__"

export interface ToolbarListActionsProps {
  searchQuery: string
  onSearchChange: (query: string) => void
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  sortField: SortField
  sortDirection: SortDirection
  onSortChange: (field: SortField, direction: SortDirection) => void
  /** Folder filter (omit to hide it, e.g. on Low stock) */
  folderFilter?: {
    folders: Folder[]
    currentFolderId: string | null
    onChange: (folderId: string | null) => void
  }
  /** More filter controls (tags, price), shown after the folder filter */
  extraFilters?: React.ReactNode
  /** When any filter is active: result count + clear-all */
  filterSummary?: { resultCount: number; onClearAll: () => void }
}

const control = "h-9 rounded-control border-border font-normal"

/** Search, folder filter, sort and grid/table toggle for the item list views. */
export function ToolbarListActions({
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  sortField,
  sortDirection,
  onSortChange,
  folderFilter,
  extraFilters,
  filterSummary,
}: ToolbarListActionsProps) {
  const currentFolder = folderFilter?.folders.find((f) => f.id === folderFilter.currentFolderId)

  return (
    <>
      <div className="relative w-full min-w-0 sm:w-auto sm:flex-1 lg:max-w-sm">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          placeholder="Filter by name, SKU or tag…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-9 rounded-control ps-9 pe-9 text-body [&::-webkit-search-cancel-button]:appearance-none"
          aria-label="Filter items"
        />
        {searchQuery.length > 0 && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute end-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-hover hover:text-foreground"
            aria-label="Clear filter"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {folderFilter && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className={cn(control, currentFolder && "border-primary text-foreground")}>
              {currentFolder ? (
                <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: currentFolder.color }} aria-hidden />
              ) : (
                <FolderIcon className="size-4 text-muted-foreground" />
              )}
              <span className="max-w-40 truncate">{currentFolder?.name ?? "All folders"}</span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-80 w-56">
            <DropdownMenuRadioGroup
              value={folderFilter.currentFolderId ?? ALL_FOLDERS}
              onValueChange={(v) => folderFilter.onChange(v === ALL_FOLDERS ? null : v)}
            >
              <DropdownMenuRadioItem value={ALL_FOLDERS}>All folders</DropdownMenuRadioItem>
              {folderFilter.folders.length > 0 && <DropdownMenuSeparator />}
              {folderFilter.folders.map((f) => (
                <DropdownMenuRadioItem key={f.id} value={f.id}>
                  <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: f.color }} aria-hidden />
                  <span className="truncate">{f.name}</span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {extraFilters}

      {filterSummary && (
        <p className="flex items-center gap-1 text-label text-muted-foreground">
          <span className="tabular-nums">
            {filterSummary.resultCount} {filterSummary.resultCount === 1 ? "result" : "results"}
          </span>
          <span aria-hidden>·</span>
          <button type="button" onClick={filterSummary.onClearAll} className="rounded-nav text-primary hover:underline">
            Clear filters
          </button>
        </p>
      )}

      <div className="ms-auto flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className={control} aria-label={`Sort: ${SORT_LABELS[sortField]}, ${sortDirection === "asc" ? "ascending" : "descending"}`}>
              <ArrowDownUp className="size-4 text-muted-foreground" />
              <span className="hidden sm:inline">{SORT_LABELS[sortField]}</span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="text-section font-normal text-muted-foreground">Sort by</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={sortField} onValueChange={(v) => onSortChange(v as SortField, sortDirection)}>
              {(Object.keys(SORT_LABELS) as SortField[]).map((field) => (
                <DropdownMenuRadioItem key={field} value={field}>
                  {SORT_LABELS[field]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-section font-normal text-muted-foreground">Order</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={sortDirection} onValueChange={(v) => onSortChange(sortField, v as SortDirection)}>
              <DropdownMenuRadioItem value="asc">Ascending</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="desc">Descending</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <div role="group" aria-label="View as" className="flex rounded-control border border-border p-0.5">
          {(
            [
              ["grid", LayoutGrid, "Grid view"],
              ["list", List, "Table view"],
            ] as const
          ).map(([mode, Icon, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onViewModeChange(mode)}
              aria-pressed={viewMode === mode}
              aria-label={label}
              className={cn(
                "flex size-8 items-center justify-center rounded-nav",
                viewMode === mode ? "bg-hover text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
