"use client"

import { useMemo, useState } from "react"
import { FolderPlus, MoreVertical, Plus, SlidersHorizontal } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Folder, InventoryItem } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"
import { formatCompactCurrency, itemValue } from "../format"

const VISIBLE = 5

interface FoldersCardProps {
  folders: Folder[]
  items: InventoryItem[]
  onSelectFolder: (folderId: string) => void
  onAddFolder: () => void
  onChooseFolders: () => void
  className?: string
}

/** Folders ranked by the value of the items directly inside them. */
export function FoldersCard({ folders, items, onSelectFolder, onAddFolder, onChooseFolders, className }: FoldersCardProps) {
  const [expanded, setExpanded] = useState(false)

  const rows = useMemo(() => {
    const valueByFolder = new Map<string, number>()
    for (const item of items) {
      if (item.folderId) valueByFolder.set(item.folderId, (valueByFolder.get(item.folderId) ?? 0) + itemValue(item))
    }
    return folders
      .map((folder) => ({ folder, value: valueByFolder.get(folder.id) ?? 0 }))
      .sort((a, b) => b.value - a.value)
  }, [folders, items])

  const visible = expanded ? rows : rows.slice(0, VISIBLE)
  const hidden = rows.length - VISIBLE

  return (
    <Card className={cn("gap-3", className)}>
      <div className="flex items-center justify-between gap-2 px-5">
        <h2 className="text-card-title text-foreground">Folders</h2>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="rounded-full bg-subtle hover:bg-hover" onClick={onAddFolder} aria-label="New folder">
            <Plus className="size-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full" aria-label="Folder options">
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onChooseFolders}>
                <SlidersHorizontal className="size-4" />
                Choose dashboard folders
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-8 text-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-accent-soft">
            <FolderPlus className="size-4 text-primary" />
          </span>
          <p className="text-body text-foreground">No folders yet</p>
          <p className="text-label text-muted-foreground">Group items by room, project or supplier.</p>
          <Button size="sm" variant="outline" className="mt-1 rounded-full" onClick={onAddFolder}>
            <Plus className="size-4" />
            New folder
          </Button>
        </div>
      ) : (
        <ul className="px-2">
          {visible.map(({ folder, value }) => (
            <li key={folder.id}>
              <button
                type="button"
                onClick={() => onSelectFolder(folder.id)}
                className="flex h-11 w-full items-center gap-3 rounded-nav px-3 text-start hover:bg-hover"
              >
                <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: folder.color }} aria-hidden />
                <span className="min-w-0 flex-1 truncate text-body text-foreground">{folder.name}</span>
                <span className="text-label tabular-nums text-muted-foreground">
                  {folder.itemCount} {folder.itemCount === 1 ? "item" : "items"}
                </span>
                <span className="w-16 text-end text-body tabular-nums text-foreground">{formatCompactCurrency(value)}</span>
              </button>
            </li>
          ))}
          {hidden > 0 && (
            <li>
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                aria-expanded={expanded}
                className="flex h-11 w-full items-center gap-3 rounded-nav px-3 text-start text-body text-foreground hover:bg-hover"
              >
                {expanded ? (
                  "Show less"
                ) : (
                  <>
                    <span className="flex size-7 items-center justify-center rounded-full bg-hover text-section tabular-nums text-muted-foreground">
                      +{hidden}
                    </span>
                    View all folders
                  </>
                )}
              </button>
            </li>
          )}
        </ul>
      )}
    </Card>
  )
}
