"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { Bell, BellOff, BellRing, ChevronDown, FolderPlus, LogOut, Menu, Plus, Search, Settings, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { clearSession, fetchSessionUserId } from "@/lib/inventory-store"
import { clearChatSearchStorageForSignOut } from "@/lib/use-chat-search"
import type { Folder, InventoryItem } from "@/lib/inventory-types"
import { useShell } from "./app-shell"
import { CommandSearch, Kbd } from "./command-search"

interface TopBarProps {
  folders: Folder[]
  displayName: string
  lowStockItems: InventoryItem[]
  /** Omit to hide the "Add item" button (e.g. on pages without the item dialog) */
  onAddItem?: () => void
  onAddFolder?: () => void
  onOpenSettings: () => void
  onViewLowStock: () => void
  /** Open an item; defaults to navigating to it on the items page */
  onSelectItem?: (item: InventoryItem) => void
}

const NOTIFICATION_LIMIT = 5

const subscribeNoop = () => () => {}
function useIsMac() {
  return useSyncExternalStore(
    subscribeNoop,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => true
  )
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase()
}

/**
 * Global top bar: menu (below lg), ⌘K search, Add item split button,
 * low-stock notifications, account menu. Hosts the ⌘K CommandSearch dialog.
 */
export function TopBar({
  folders,
  displayName,
  lowStockItems,
  onAddItem,
  onAddFolder,
  onOpenSettings,
  onViewLowStock,
  onSelectItem,
}: TopBarProps) {
  const router = useRouter()
  const { setMobileNavOpen, openSearch, searchTarget } = useShell()
  const isMac = useIsMac()
  const [userId, setUserId] = useState<string | null>(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  useEffect(() => {
    fetchSessionUserId().then(setUserId)
  }, [])

  const selectItem = (item: InventoryItem) => {
    setNotificationsOpen(false)
    if (onSelectItem) onSelectItem(item)
    else router.push(`/?view=all-items&selectedItem=${encodeURIComponent(item.id)}`)
  }

  const handleSignOut = async () => {
    try {
      clearChatSearchStorageForSignOut(userId)
      await clearSession()
      router.push("/auth/login")
      router.refresh()
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-topbar shrink-0 items-center gap-2 bg-background px-4 sm:gap-3 lg:px-8">
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 rounded-full lg:hidden"
        onClick={() => setMobileNavOpen(true)}
        aria-label="Open menu"
      >
        <Menu className="size-4" />
      </Button>

      {/* Search trigger, styled as an input */}
      <button
        type="button"
        onClick={openSearch}
        aria-keyshortcuts="Meta+K Control+K"
        className="flex h-10 min-w-0 flex-1 items-center gap-3 rounded-control border border-border bg-background px-3 text-start text-body text-muted-foreground hover:bg-subtle lg:max-w-3xl"
      >
        <Search className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">
          <span className="sm:hidden">Search</span>
          <span className="hidden sm:inline">Search or ask anything…</span>
        </span>
        <span className="hidden shrink-0 items-center sm:flex" aria-hidden>
          <Kbd>{isMac ? "⌘" : "Ctrl"}</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <div className="ms-auto flex shrink-0 items-center gap-2">
        {onAddItem && (
          <div className="flex h-10 items-center rounded-full border border-border bg-background">
            <button
              type="button"
              onClick={onAddItem}
              className="flex h-full items-center gap-2 rounded-s-full ps-3 pe-2 text-body font-medium text-foreground hover:bg-subtle sm:ps-4 sm:pe-3"
              aria-label="Add item"
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">Add item</span>
            </button>
            <span className="h-5 w-px bg-border" aria-hidden />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex h-full items-center rounded-e-full ps-2 pe-3 text-muted-foreground hover:bg-subtle hover:text-foreground"
                  aria-label="More ways to add"
                >
                  <ChevronDown className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onClick={onAddItem}>
                  <Plus className="size-4" />
                  Add item
                </DropdownMenuItem>
                {onAddFolder && (
                  <DropdownMenuItem onClick={onAddFolder}>
                    <FolderPlus className="size-4" />
                    New folder
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem disabled>
                  <Upload className="size-4" />
                  Import CSV
                  <span className="ms-auto text-section">Soon</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        {/* Notifications: low-stock items (no read state exists, so none is invented) */}
        <Popover open={notificationsOpen} onOpenChange={setNotificationsOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative size-10 rounded-full bg-subtle hover:bg-hover"
              aria-label={
                lowStockItems.length > 0
                  ? `Notifications, ${lowStockItems.length} low-stock item${lowStockItems.length === 1 ? "" : "s"}`
                  : "Notifications"
              }
            >
              <Bell className="size-4" />
              {lowStockItems.length > 0 && (
                <span className="absolute end-2.5 top-2.5 size-2 rounded-full bg-primary ring-2 ring-subtle" aria-hidden />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="flex h-12 items-center justify-between border-b border-border px-4">
              <p className="text-card-title font-medium">Updates</p>
              {lowStockItems.length > 0 && (
                <span className="text-label tabular-nums text-muted-foreground">{lowStockItems.length}</span>
              )}
            </div>
            {lowStockItems.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <span className="flex size-10 items-center justify-center rounded-full bg-subtle">
                  <BellOff className="size-4 text-muted-foreground" />
                </span>
                <p className="text-body text-foreground">No updates</p>
                <p className="text-label text-muted-foreground">Low-stock alerts will show up here.</p>
              </div>
            ) : (
              <>
                <ul className="max-h-80 overflow-y-auto p-2">
                  {lowStockItems.slice(0, NOTIFICATION_LIMIT).map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => selectItem(item)}
                        className="flex w-full items-center gap-3 rounded-nav px-2 py-2 text-start hover:bg-hover"
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft">
                          <BellRing className="size-4 text-primary" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-body text-foreground">{item.name} is running low</span>
                          <span className="block text-label tabular-nums text-muted-foreground">
                            Qty {item.quantity} · min {item.minQuantity}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-border p-2">
                  <Button
                    variant="ghost"
                    className="w-full justify-center rounded-control text-primary"
                    onClick={() => {
                      setNotificationsOpen(false)
                      onViewLowStock()
                    }}
                  >
                    View all low stock
                    {lowStockItems.length > NOTIFICATION_LIMIT && (
                      <span className="tabular-nums">({lowStockItems.length})</span>
                    )}
                  </Button>
                </div>
              </>
            )}
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2"
              aria-label={`Account menu for ${displayName}`}
            >
              <Avatar className="size-10">
                <AvatarFallback>{initials(displayName)}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <span className="block truncate text-body font-medium text-foreground">{displayName}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onOpenSettings}>
              <Settings className="size-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleSignOut}>
              <LogOut className="size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {searchTarget === "dialog" && <CommandSearch folders={folders} userId={userId} />}
    </header>
  )
}

