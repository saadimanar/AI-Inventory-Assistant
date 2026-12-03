"use client"

import { useState } from "react"
import {
  BarChart3,
  BellRing,
  ChevronDown,
  ChevronRight,
  Folder as FolderIcon,
  Home,
  MoreHorizontal,
  Package,
  PanelLeft,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
  Tag,
  Trash2,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Folder } from "@/lib/inventory-types"
import { useShell } from "./app-shell"

interface SidebarProps {
  folders: Folder[]
  currentView: string
  currentFolderId: string | null
  lowStockCount: number
  /** Total items, shown as a count on "All items" (omit to hide) */
  itemCount?: number
  onViewChange: (view: string) => void
  onFolderSelect: (folderId: string | null) => void
  onAddFolder: () => void
  onRenameFolder?: (folder: Folder) => void
  onDeleteFolder?: (folder: Folder) => void
  isSidebarCollapsed?: boolean
  onToggleSidebar?: () => void
}

export function Sidebar(props: SidebarProps) {
  const { mobileNavOpen, setMobileNavOpen } = useShell()
  const collapsed = Boolean(props.isSidebarCollapsed)

  return (
    <>
      {/* Desktop: fixed rail */}
      <aside
        className={cn(
          "fixed inset-y-0 start-0 z-40 hidden flex-col border-e border-border bg-sidebar lg:flex",
          "transition-[width] duration-[var(--duration-slow)] ease-[var(--ease)]",
          collapsed ? "w-sidebar-collapsed" : "w-sidebar"
        )}
        aria-label="Sidebar"
      >
        <SidebarContent {...props} collapsed={collapsed} onNavigate={() => {}} />
      </aside>

      {/* Below lg: drawer */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          aria-describedby={undefined}
          className="w-sidebar border-e bg-sidebar p-0 lg:hidden"
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent
            {...props}
            collapsed={false}
            onNavigate={() => setMobileNavOpen(false)}
            onClose={() => setMobileNavOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  )
}

interface SidebarContentProps extends SidebarProps {
  collapsed: boolean
  /** Called after any navigation (closes the mobile drawer) */
  onNavigate: () => void
  /** Mobile drawer close button */
  onClose?: () => void
}

function SidebarContent({
  folders,
  currentView,
  currentFolderId,
  lowStockCount,
  itemCount,
  onViewChange,
  onFolderSelect,
  onAddFolder,
  onRenameFolder,
  onDeleteFolder,
  onToggleSidebar,
  collapsed,
  onNavigate,
  onClose,
}: SidebarContentProps) {
  const [foldersOpen, setFoldersOpen] = useState(true)
  const [folderSearch, setFolderSearch] = useState("")

  const filteredFolders = folders.filter((f) => f.name.toLowerCase().includes(folderSearch.toLowerCase()))
  const rootFolders = filteredFolders.filter((f) => !f.parentId)

  const go = (view: string) => {
    onViewChange(view)
    onNavigate()
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header: app switcher + collapse / close */}
      <div className={cn("flex h-topbar shrink-0 items-center gap-1 px-3", collapsed && "justify-center px-2")}>
        {!collapsed && <WorkspaceSwitcher onOpenSettings={() => go("settings")} />}
        {onClose && (
          <Button variant="ghost" size="icon" className="ms-auto rounded-full" onClick={onClose} aria-label="Close menu">
            <X className="size-4" />
          </Button>
        )}
        {!onClose && onToggleSidebar && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn("rounded-full text-muted-foreground", !collapsed && "ms-auto")}
                onClick={onToggleSidebar}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? (
                  <PanelLeft className="size-4 rtl:-scale-x-100" />
                ) : (
                  <PanelLeftClose className="size-4 rtl:-scale-x-100" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">{collapsed ? "Expand sidebar" : "Collapse sidebar"}</TooltipContent>
          </Tooltip>
        )}
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className={cn("px-3 pb-6 pt-2", collapsed && "px-2")}>
          <nav aria-label="Main navigation" className="flex flex-col gap-0.5">
            <NavItem icon={Home} label="Home" collapsed={collapsed} active={currentView === "dashboard"} onClick={() => go("dashboard")} />
            <NavItem
              icon={Package}
              label="All items"
              collapsed={collapsed}
              active={currentView === "all-items"}
              badge={itemCount}
              onClick={() => go("all-items")}
            />

            {/* Folders: collapsible */}
            {collapsed ? (
              <NavItem icon={FolderIcon} label="Folders" collapsed onClick={onToggleSidebar ?? (() => {})} />
            ) : (
              <div className="group/folders flex h-9 items-center rounded-nav text-muted-foreground hover:bg-hover hover:text-foreground">
                <button
                  type="button"
                  onClick={() => setFoldersOpen((o) => !o)}
                  aria-expanded={foldersOpen}
                  className="flex h-full min-w-0 flex-1 items-center gap-3 rounded-nav px-3 text-body"
                >
                  <FolderIcon className="size-4 shrink-0" />
                  <span className="truncate">Folders</span>
                  <ChevronDown
                    className={cn("size-4 shrink-0 transition-transform", !foldersOpen && "-rotate-90 rtl:rotate-90")}
                    aria-hidden
                  />
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="me-1 size-7 rounded-full text-muted-foreground hover:bg-background"
                  onClick={onAddFolder}
                  aria-label="New folder"
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            )}

            {!collapsed && foldersOpen && (
              <div className="flex flex-col gap-0.5 pb-1 ps-4">
                {folders.length > 4 && (
                  <div className="relative py-1">
                    <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                    <Input
                      placeholder="Search folders…"
                      aria-label="Search folders"
                      value={folderSearch}
                      onChange={(e) => setFolderSearch(e.target.value)}
                      className="h-8 rounded-nav bg-background ps-8 text-label"
                    />
                  </div>
                )}
                {rootFolders.length === 0 && (
                  <p className="px-3 py-1.5 text-label text-muted-foreground">
                    {folders.length === 0 ? "No folders yet" : "No matching folders"}
                  </p>
                )}
                {rootFolders.map((folder) => (
                  <FolderItem
                    key={folder.id}
                    folder={folder}
                    subfolders={filteredFolders.filter((f) => f.parentId === folder.id)}
                    selectedFolderId={currentView === "folder" ? currentFolderId : null}
                    onSelect={(id) => {
                      onFolderSelect(id)
                      go("folder")
                    }}
                    onRenameFolder={onRenameFolder}
                    onDeleteFolder={onDeleteFolder}
                  />
                ))}
              </div>
            )}

            <NavItem icon={Tag} label="Tags" collapsed={collapsed} soon />
            <NavItem icon={BarChart3} label="Insights" collapsed={collapsed} soon />
          </nav>

          <div className={cn("mt-6", collapsed && "mt-4 border-t border-border pt-4")}>
            {!collapsed && (
              <p className="mb-1 px-3 text-section text-muted-foreground" id="sidebar-workflows">
                Workflows
              </p>
            )}
            <nav aria-labelledby={collapsed ? undefined : "sidebar-workflows"} aria-label={collapsed ? "Workflows" : undefined} className="flex flex-col gap-0.5">
              <NavItem icon={Upload} label="Import" collapsed={collapsed} soon />
              <NavItem
                icon={BellRing}
                label="Low stock alerts"
                collapsed={collapsed}
                active={currentView === "low-stock"}
                badge={lowStockCount > 0 ? lowStockCount : undefined}
                onClick={() => go("low-stock")}
              />
              <NavItem icon={Settings} label="Settings" collapsed={collapsed} active={currentView === "settings"} onClick={() => go("settings")} />
            </nav>
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}

function WorkspaceSwitcher({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex h-10 min-w-0 items-center gap-2 rounded-nav px-2 text-body font-medium text-foreground hover:bg-hover"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-nav bg-primary text-primary-foreground">
            <Package className="size-4" />
          </span>
          <span className="truncate">Inventory</span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel className="text-section font-normal text-muted-foreground">Workspace</DropdownMenuLabel>
        <DropdownMenuItem disabled>
          <Package className="size-4" />
          Inventory
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onOpenSettings}>
          <Settings className="size-4" />
          Settings
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface NavItemProps {
  icon: LucideIcon
  label: string
  collapsed: boolean
  active?: boolean
  badge?: number
  /** Not built yet: rendered disabled with a "Soon" hint */
  soon?: boolean
  onClick?: () => void
}

function NavItem({ icon: Icon, label, collapsed, active, badge, soon, onClick }: NavItemProps) {
  const button = (
    <button
      type="button"
      onClick={soon ? undefined : onClick}
      aria-disabled={soon || undefined}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? (soon ? `${label} (coming soon)` : label) : undefined}
      className={cn(
        "flex h-9 w-full items-center gap-3 rounded-nav px-3 text-body",
        collapsed && "justify-center px-0",
        active
          ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
          : soon
            ? "cursor-default text-faint"
            : "text-muted-foreground hover:bg-hover hover:text-foreground"
      )}
    >
      <Icon className="size-4 shrink-0" />
      {!collapsed && <span className="min-w-0 flex-1 truncate text-start">{label}</span>}
      {!collapsed && soon && (
        <span className="rounded-full border border-border px-1.5 text-section text-muted-foreground">Soon</span>
      )}
      {!collapsed && badge != null && (
        <span className="min-w-5 rounded-full bg-accent-soft px-1.5 text-center text-section font-medium tabular-nums text-primary">
          {badge}
        </span>
      )}
    </button>
  )

  if (!collapsed) return button
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right">
        {label}
        {soon ? " · Soon" : badge != null ? ` · ${badge}` : ""}
      </TooltipContent>
    </Tooltip>
  )
}

interface FolderItemProps {
  folder: Folder
  subfolders: Folder[]
  selectedFolderId: string | null
  onSelect: (id: string) => void
  onRenameFolder?: (folder: Folder) => void
  onDeleteFolder?: (folder: Folder) => void
  depth?: number
}

function FolderItem({
  folder,
  subfolders,
  selectedFolderId,
  onSelect,
  onRenameFolder,
  onDeleteFolder,
  depth = 0,
}: FolderItemProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const hasChildren = subfolders.length > 0
  const isSelected = selectedFolderId === folder.id
  const showActions = Boolean(onRenameFolder || onDeleteFolder)

  return (
    <div>
      <div
        className={cn(
          "group/folder flex h-8 items-center gap-1 rounded-nav pe-1",
          isSelected ? "bg-sidebar-accent text-foreground" : "text-muted-foreground hover:bg-hover hover:text-foreground"
        )}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setIsExpanded((e) => !e)}
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? "Collapse" : "Expand"} ${folder.name}`}
            className="flex size-6 shrink-0 items-center justify-center rounded-full hover:bg-background"
          >
            <ChevronRight className={cn("size-4 transition-transform rtl:-scale-x-100", isExpanded && "rotate-90")} />
          </button>
        ) : (
          <span className="size-6 shrink-0" aria-hidden />
        )}
        <button
          type="button"
          onClick={() => onSelect(folder.id)}
          aria-current={isSelected ? "page" : undefined}
          className={cn("flex h-full min-w-0 flex-1 items-center gap-2 text-start text-body", isSelected && "font-medium")}
        >
          {/* Folder colour is user data: shown only as a small dot */}
          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: folder.color }} aria-hidden />
          <span className="min-w-0 flex-1 truncate">{folder.name}</span>
          <span className="text-section tabular-nums text-muted-foreground max-lg:hidden lg:group-hover/folder:hidden lg:group-focus-within/folder:hidden">
            {folder.itemCount}
          </span>
        </button>
        {showActions && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-6 rounded-full hover:bg-background lg:hidden lg:group-hover/folder:flex lg:group-focus-within/folder:flex lg:data-[state=open]:flex"
                aria-label={`Actions for ${folder.name}`}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onRenameFolder && (
                <DropdownMenuItem onClick={() => onRenameFolder(folder)}>
                  <Pencil className="size-4" />
                  Rename
                </DropdownMenuItem>
              )}
              {onDeleteFolder && (
                <DropdownMenuItem variant="destructive" onClick={() => onDeleteFolder(folder)}>
                  <Trash2 className="size-4" />
                  Delete
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {hasChildren && isExpanded && (
        <div className="mt-0.5 flex flex-col gap-0.5 ps-4">
          {subfolders.map((child) => (
            <FolderItem
              key={child.id}
              folder={child}
              subfolders={[]}
              selectedFolderId={selectedFolderId}
              onSelect={onSelect}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}
