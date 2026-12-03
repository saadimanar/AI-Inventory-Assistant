"use client"

import { useMemo, useState } from "react"
import { ChevronDown, Folder as FolderIcon, History, Package } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Folder, InventoryItem } from "@/lib/inventory-types"
import { formatShortDate } from "../format"

type ActivityFilter = "all" | "items" | "folders"
const FILTER_LABELS: Record<ActivityFilter, string> = { all: "All activity", items: "Items", folders: "Folders" }
const PAGE = 5
const MAX = 20

interface ActivityEntry {
  id: string
  type: "item" | "folder"
  targetName: string
  locationName: string
  date: Date
}

interface ActivityCardProps {
  items: InventoryItem[]
  folders: Folder[]
  userDisplayName: string
}

/** "Created" events derived from items and folders (the only activity the data records). */
export function ActivityCard({ items, folders, userDisplayName }: ActivityCardProps) {
  const [filter, setFilter] = useState<ActivityFilter>("all")
  const [expanded, setExpanded] = useState(false)

  const activities = useMemo(() => {
    const entries: ActivityEntry[] = [
      ...items.map((item) => ({
        id: `item-${item.id}`,
        type: "item" as const,
        targetName: item.name,
        locationName: folders.find((f) => f.id === item.folderId)?.name ?? "Items",
        date: item.createdAt,
      })),
      ...folders.map((folder) => ({
        id: `folder-${folder.id}`,
        type: "folder" as const,
        targetName: folder.name,
        locationName: (folder.parentId && folders.find((f) => f.id === folder.parentId)?.name) || "Items",
        date: folder.createdAt,
      })),
    ]
    return entries.sort((a, b) => b.date.getTime() - a.date.getTime())
  }, [items, folders])

  const filtered = activities.filter((a) => filter === "all" || (filter === "items" ? a.type === "item" : a.type === "folder"))
  const visible = filtered.slice(0, expanded ? MAX : PAGE)

  return (
    <Card className="gap-3">
      <div className="flex items-center justify-between gap-2 px-5">
        <h2 className="text-card-title text-foreground">Activity</h2>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="-me-2 rounded-control font-normal text-muted-foreground">
              {FILTER_LABELS[filter]}
              <ChevronDown className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={filter} onValueChange={(v) => setFilter(v as ActivityFilter)}>
              {(Object.keys(FILTER_LABELS) as ActivityFilter[]).map((f) => (
                <DropdownMenuRadioItem key={f} value={f}>
                  {FILTER_LABELS[f]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-5 py-8 text-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-subtle">
            <History className="size-4 text-muted-foreground" />
          </span>
          <p className="text-body text-foreground">No activity yet</p>
          <p className="text-label text-muted-foreground">New items and folders will appear here.</p>
        </div>
      ) : (
        <ul className="px-5">
          {visible.map((a) => (
            <li key={a.id} className="flex min-h-11 items-center gap-3 border-b border-border py-2 last:border-b-0">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-subtle">
                {a.type === "item" ? <Package className="size-4 text-muted-foreground" /> : <FolderIcon className="size-4 text-muted-foreground" />}
              </span>
              <p className="min-w-0 flex-1 text-body text-muted-foreground">
                {userDisplayName} added {a.type === "item" ? "item" : "folder"}{" "}
                <span className="text-foreground">{a.targetName}</span> in{" "}
                <span className="text-foreground">{a.locationName}</span>
              </p>
              <time dateTime={a.date.toISOString()} className="shrink-0 text-label tabular-nums text-muted-foreground">
                {formatShortDate(a.date)}
              </time>
            </li>
          ))}
        </ul>
      )}

      {filtered.length > PAGE && (
        <div className="px-5">
          <Button variant="ghost" size="sm" className="-ms-2 rounded-control text-primary hover:text-primary" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded}>
            {expanded ? "Show less" : `Show more (${Math.min(filtered.length, MAX) - PAGE})`}
          </Button>
        </div>
      )}
    </Card>
  )
}
