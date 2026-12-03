"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useRouter, useSearchParams, usePathname } from "next/navigation"
import { toast } from "sonner"
import { AppShell } from "./app-shell"
import { Sidebar } from "./sidebar"
import { TopBar } from "./top-bar"
import { EMPTY_FILTERS, PriceFilter, TagFilter, activeFilterCount, applyItemFilters, type ItemFilters } from "./item-filters"
import { Button } from "@/components/ui/button"
import { CloudOff, RotateCcw } from "lucide-react"
import { Dashboard } from "./dashboard"
import { Toolbar, ToolbarListActions } from "./toolbar"
import { ContentWindow } from "./content-window"
import { ItemGrid } from "./item-grid"
import { LoadingSkeleton } from "./loading-skeleton"
import { ItemFormDialog } from "./item-form-dialog"
import { FolderFormDialog } from "./folder-form-dialog"
import { ItemDetailPanel } from "./item-detail-panel"
import { DeleteDialog } from "./delete-dialog"
import { DashboardFolderDrawer } from "./dashboard-folder-drawer"
import { Settings } from "./settings"
import type { InventoryItem, Folder, ViewMode, SortField, SortDirection } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"
import {
  getItems,
  getFolders,
  getLowStockItems,
  addItem,
  updateItem,
  deleteItem,
  addFolder,
  updateFolder,
  deleteFolder,
  getCurrentUserDisplayName,
} from "@/lib/inventory-store"
import { useSidebarCollapsed } from "@/lib/use-sidebar-collapsed"

export function InventoryApp() {
  const router = useRouter()
  const { isSidebarCollapsed, toggleSidebar } = useSidebarCollapsed()
  // State
  const [currentView, setCurrentView] = useState("dashboard")
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<ViewMode>("grid")
  const [sortField, setSortField] = useState<SortField>("updatedAt")
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc")

  // Dialog states
  const [itemFormOpen, setItemFormOpen] = useState(false)
  const [folderFormOpen, setFolderFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null)
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null)
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null)
  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null)
  const [folderDeleteDialogOpen, setFolderDeleteDialogOpen] = useState(false)
  const [folderDrawerOpen, setFolderDrawerOpen] = useState(false)
  /** Dashboard folder filter: null = All Items, otherwise only these folder IDs. */
  const [dashboardFolderIds, setDashboardFolderIds] = useState<string[] | null>(null)

  // Data state
  const [items, setItems] = useState<InventoryItem[]>([])
  const [folders, setFolders] = useState<Folder[]>([])
  const [lowStockItems, setLowStockItems] = useState<InventoryItem[]>([])
  const [userDisplayName, setUserDisplayName] = useState("User")
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [itemFilters, setItemFilters] = useState<ItemFilters>(EMPTY_FILTERS)

  // Load data
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true)
      setLoadError(false)
      const [itemsData, foldersData, lowStockData, displayName] = await Promise.all([
        getItems(),
        getFolders(),
        getLowStockItems(),
        getCurrentUserDisplayName(),
      ])
      setItems(itemsData)
      setFolders(foldersData)
      setLowStockItems(lowStockData)
      setUserDisplayName(displayName)
    } catch (error) {
      console.error("Error loading data:", error)
      setLoadError(true)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Sync state from URL when on main inventory page (e.g. coming from Advanced Search with selectedItem)
  useEffect(() => {
    if (pathname !== "/" || !searchParams) return
    const view = searchParams.get("view")
    const folderId = searchParams.get("folderId")
    const selectedItemId = searchParams.get("selectedItem")
    if (view && ["dashboard", "all-items", "low-stock", "folder", "settings"].includes(view)) {
      setCurrentView(view)
      if (view === "folder" && folderId) {
        setCurrentFolderId(folderId)
      } else if (view !== "folder") {
        setCurrentFolderId(null)
      }
    }
    if (selectedItemId && items.length > 0) {
      const found = items.find((i) => i.id === selectedItemId)
      if (found) setSelectedItem(found)
    }
  }, [pathname, searchParams, items])

  // Get displayed items based on current view
  const displayedItems = useMemo(() => {
    let result: InventoryItem[]

    if (currentView === "low-stock") {
      result = lowStockItems
    } else if (currentView === "folder" && currentFolderId) {
      result = items.filter((item) => item.folderId === currentFolderId)
    } else if (currentView === "all-items") {
      result = items
    } else {
      result = []
    }

    // Apply search filter
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase()
      result = result.filter(
        (item) =>
          item.name.toLowerCase().includes(lowerQuery) ||
          item.description.toLowerCase().includes(lowerQuery) ||
          item.sku.toLowerCase().includes(lowerQuery) ||
          item.tags.some((tag) => tag.toLowerCase().includes(lowerQuery))
      )
    }

    // Apply sorting
    result = [...result].sort((a, b) => {
      let comparison = 0
      switch (sortField) {
        case "name":
          comparison = a.name.localeCompare(b.name)
          break
        case "quantity":
          comparison = a.quantity - b.quantity
          break
        case "price":
          comparison = a.price - b.price
          break
        case "updatedAt":
          comparison = a.updatedAt.getTime() - b.updatedAt.getTime()
          break
      }
      return sortDirection === "asc" ? comparison : -comparison
    })

    return result
  }, [currentView, currentFolderId, searchQuery, sortField, sortDirection, items, lowStockItems])

  // View-only tag/price filters, applied after search + sort
  const visibleItems = useMemo(() => applyItemFilters(displayedItems, itemFilters), [displayedItems, itemFilters])
  const isFiltered = searchQuery !== "" || activeFilterCount(itemFilters) > 0
  const clearFilters = () => {
    setSearchQuery("")
    setItemFilters(EMPTY_FILTERS)
  }

  // Get recently updated items for dashboard
  const recentItems = useMemo(() => {
    return [...items].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 5)
  }, [items])

  // Dashboard folder filter: restrict data to selected folders (null = all)
  const dashboardItems = useMemo(() => {
    if (dashboardFolderIds === null) return items
    const set = new Set(dashboardFolderIds)
    return items.filter((i) => i.folderId != null && set.has(i.folderId))
  }, [items, dashboardFolderIds])

  const dashboardStats = useMemo(() => {
    const totalItems = dashboardItems.reduce((sum, i) => sum + i.quantity, 0)
    const totalValue = dashboardItems.reduce((sum, i) => sum + i.quantity * i.price, 0)
    const lowStockCount = dashboardItems.filter((i) => i.quantity <= i.minQuantity).length
    const totalFolders =
      dashboardFolderIds === null ? folders.length : dashboardFolderIds.length
    return { totalItems, totalValue, lowStockItems: lowStockCount, totalFolders }
  }, [dashboardItems, dashboardFolderIds, folders.length])

  const dashboardLowStockItems = useMemo(() => {
    const ids = new Set(dashboardItems.map((i) => i.id))
    return lowStockItems.filter((i) => ids.has(i.id))
  }, [lowStockItems, dashboardItems])

  const dashboardRecentItems = useMemo(() => {
    return [...dashboardItems]
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, 5)
  }, [dashboardItems])

  const dashboardFolders = useMemo(() => {
    if (dashboardFolderIds === null) return folders
    const set = new Set(dashboardFolderIds)
    return folders.filter((f) => set.has(f.id))
  }, [folders, dashboardFolderIds])

  // Handlers
  const handleAddItem = () => {
    setEditingItem(null)
    setItemFormOpen(true)
  }

  const handleEditItem = (item: InventoryItem) => {
    setEditingItem(item)
    setItemFormOpen(true)
  }

  const handleDeleteItem = (item: InventoryItem) => {
    setItemToDelete(item)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (itemToDelete) {
      try {
        await deleteItem(itemToDelete.id)
        if (selectedItem?.id === itemToDelete.id) {
          setSelectedItem(null)
        }
        await loadData()
      } catch (error) {
        console.error("Error deleting item:", error)
        toast.error("Failed to delete item")
      }
    }
    setDeleteDialogOpen(false)
    setItemToDelete(null)
  }

  const handleSaveItem = async (data: Omit<InventoryItem, "id" | "createdAt" | "updatedAt">) => {
    try {
      if (editingItem) {
        const updated = await updateItem(editingItem.id, data)
        if (updated && selectedItem?.id === editingItem.id) {
          setSelectedItem(updated)
        }
      } else {
        await addItem(data)
      }
      await loadData()
    } catch (error) {
      console.error("Error saving item:", error)
      toast.error(error instanceof Error ? error.message : "Failed to save item")
    }
  }

  const handleAddFolder = () => {
    setEditingFolder(null)
    setFolderFormOpen(true)
  }

  const handleRenameFolder = (folder: Folder) => {
    setEditingFolder(folder)
    setFolderFormOpen(true)
  }

  const handleDeleteFolder = (folder: Folder) => {
    setFolderToDelete(folder)
    setFolderDeleteDialogOpen(true)
  }

  const handleConfirmDeleteFolder = async () => {
    if (!folderToDelete) return
    try {
      await deleteFolder(folderToDelete.id)
      if (currentFolderId === folderToDelete.id) {
        setCurrentFolderId(null)
        setCurrentView("dashboard")
      }
      await loadData()
    } catch (error) {
      console.error("Error deleting folder:", error)
      toast.error("Failed to delete folder")
    }
    setFolderDeleteDialogOpen(false)
    setFolderToDelete(null)
  }

  const handleSaveFolder = async (data: Omit<Folder, "id" | "createdAt" | "itemCount">) => {
    try {
      if (editingFolder) {
        await updateFolder(editingFolder.id, data)
      } else {
        await addFolder(data)
      }
      await loadData()
    } catch (error) {
      console.error("Error saving folder:", error)
      toast.error(error instanceof Error ? error.message : "Failed to save folder")
    }
  }

  const handleSelectItem = (item: InventoryItem) => {
    setSelectedItem(item)
  }

  /** Open an item from anywhere: the detail panel lives in the list views. */
  const openItem = (item: InventoryItem) => {
    if (!["all-items", "low-stock", "folder"].includes(currentView)) handleViewChange("all-items")
    handleSelectItem(item)
  }

  const handleViewChange = (view: string) => {
    setCurrentView(view)
    setSearchQuery("")
    if (view !== "folder") {
      setCurrentFolderId(null)
    }
  }

  const handleSortChange = (field: SortField, direction: SortDirection) => {
    setSortField(field)
    setSortDirection(direction)
  }

  // Get page title and subtitle
  const getPageInfo = () => {
    switch (currentView) {
      case "dashboard":
        return { title: "Dashboard", subtitle: "Overview of your inventory" }
      case "all-items":
        return { title: "All items", subtitle: `${items.length} ${items.length === 1 ? "item" : "items"}` }
      case "low-stock":
        return { title: "Low stock", subtitle: `${lowStockItems.length} ${lowStockItems.length === 1 ? "item needs" : "items need"} attention` }
      case "folder":
        const folder = folders.find((f) => f.id === currentFolderId)
        return {
          title: folder?.name || "Folder",
          subtitle: `${folder?.itemCount ?? 0} ${folder?.itemCount === 1 ? "item" : "items"} in this folder`,
        }
      case "settings":
        return { title: "Settings", subtitle: "Manage your preferences" }
      default:
        return { title: "Inventory", subtitle: "" }
    }
  }

  const { title, subtitle } = getPageInfo()

  if (isLoading) {
    return <LoadingSkeleton />
  }

  return (
    <AppShell>
      <Sidebar
        folders={folders}
        currentView={currentView}
        currentFolderId={currentFolderId}
        lowStockCount={lowStockItems.length}
        itemCount={loadError ? undefined : items.length}
        onViewChange={handleViewChange}
        onFolderSelect={setCurrentFolderId}
        onAddFolder={handleAddFolder}
        onRenameFolder={handleRenameFolder}
        onDeleteFolder={handleDeleteFolder}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleSidebar={toggleSidebar}
      />

      {/* Main Content - margin when sidebar visible (RTL: ms) */}
      <main
        className={cn(
          "flex min-w-0 flex-1 flex-col overflow-x-hidden mac-transition",
          isSidebarCollapsed ? "lg:ms-sidebar-collapsed" : "lg:ms-sidebar"
        )}
      >
        <TopBar
          folders={folders}
          displayName={userDisplayName}
          lowStockItems={lowStockItems}
          onAddItem={handleAddItem}
          onAddFolder={handleAddFolder}
          onOpenSettings={() => handleViewChange("settings")}
          onViewLowStock={() => handleViewChange("low-stock")}
          onSelectItem={openItem}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0 px-4 pb-6 pt-2 lg:px-8 lg:pb-8">
          {/* Page header (Home has its own welcome row) */}
          {currentView !== "dashboard" && !loadError && (
          <Toolbar
            title={title}
            subtitle={subtitle}
            children={
              currentView === "all-items" || currentView === "low-stock" || currentView === "folder" ? (
                <ToolbarListActions
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  sortField={sortField}
                  sortDirection={sortDirection}
                  onSortChange={handleSortChange}
                  extraFilters={
                    <>
                      <TagFilter items={items} value={itemFilters.tags} onChange={(tags) => setItemFilters((f) => ({ ...f, tags }))} />
                      <PriceFilter
                        min={itemFilters.minPrice}
                        max={itemFilters.maxPrice}
                        onChange={(minPrice, maxPrice) => setItemFilters((f) => ({ ...f, minPrice, maxPrice }))}
                      />
                    </>
                  }
                  filterSummary={
                    isFiltered ? { resultCount: visibleItems.length, onClearAll: clearFilters } : undefined
                  }
                  folderFilter={
                    currentView === "low-stock"
                      ? undefined
                      : {
                          folders,
                          currentFolderId: currentView === "folder" ? currentFolderId : null,
                          onChange: (folderId) => {
                            if (folderId) {
                              setCurrentFolderId(folderId)
                              handleViewChange("folder")
                            } else {
                              handleViewChange("all-items")
                            }
                          },
                        }
                  }
                />
              ) : undefined
            }
          />
          )}

          {loadError ? (
            <div role="alert" className="mt-6 flex flex-col items-center gap-2 rounded-card border border-border px-6 py-16 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-subtle">
                <CloudOff className="size-4 text-destructive" />
              </span>
              <h2 className="mt-1 text-card-title font-medium text-foreground">Couldn’t load your inventory</h2>
              <p className="max-w-sm text-label text-muted-foreground">Check your connection and try again.</p>
              <Button variant="outline" size="sm" className="mt-2 rounded-full" onClick={loadData}>
                <RotateCcw className="size-4" />
                Retry
              </Button>
            </div>
          ) : (
          <>
          {currentView === "dashboard" && (
              <Dashboard
                stats={dashboardStats}
                lowStockItems={dashboardLowStockItems}
                recentItems={dashboardRecentItems}
                items={dashboardItems}
                folders={dashboardFolders}
                userDisplayName={userDisplayName}
                onViewLowStock={() => handleViewChange("low-stock")}
                onViewAllItems={() => handleViewChange("all-items")}
                onSelectItem={openItem}
                selectedFolderIds={dashboardFolderIds}
                allFolders={folders}
                onAddItem={handleAddItem}
                onAddFolder={handleAddFolder}
                onSelectFolder={(folderId) => {
                  setCurrentFolderId(folderId)
                  handleViewChange("folder")
                }}
                onChooseFolders={() => setFolderDrawerOpen(true)}
              />
          )}
          {currentView === "settings" && (
            <ContentWindow>
              <Settings />
            </ContentWindow>
          )}
          {(currentView === "all-items" || currentView === "low-stock" || currentView === "folder") && (
            <div className={cn("flex min-w-0 flex-1 gap-5", selectedItem && "flex-col lg:flex-row lg:items-start")}>
              <div className={cn("min-w-0 flex-1", selectedItem && "hidden lg:block")}>
                <ItemGrid
                  items={visibleItems}
                  folders={folders}
                  viewMode={viewMode}
                  onSelectItem={handleSelectItem}
                  onEditItem={handleEditItem}
                  onDeleteItem={handleDeleteItem}
                  selectedItemId={selectedItem?.id ?? null}
                  emptyState={
                    isFiltered
                      ? {
                          title: "No items match",
                          hint: searchQuery
                            ? `Nothing matches “${searchQuery}” with the current filters.`
                            : "No items match these filters.",
                          action: { label: "Clear filters", onClick: clearFilters },
                        }
                      : currentView === "low-stock"
                        ? { title: "All stocked up", hint: "No items are at or below their minimum quantity." }
                        : currentView === "folder"
                          ? { title: "This folder is empty", hint: "Add an item and choose this folder.", action: { label: "Add item", onClick: handleAddItem } }
                          : { title: "No items yet", hint: "Add your first item to start tracking stock.", action: { label: "Add item", onClick: handleAddItem } }
                  }
                />
              </div>
              {selectedItem && (
                <div className="w-full min-w-0 shrink-0 lg:sticky lg:top-topbar lg:w-96 2xl:w-xl">
                  <ItemDetailPanel
                    item={selectedItem}
                    folder={folders.find((f) => f.id === selectedItem.folderId)}
                    onClose={() => setSelectedItem(null)}
                    onEdit={() => handleEditItem(selectedItem)}
                    onDelete={() => handleDeleteItem(selectedItem)}
                  />
                </div>
              )}
            </div>
          )}
          </>
          )}
        </div>
      </main>

      {/* Dialogs - outside main */}
      <ItemFormDialog
        open={itemFormOpen}
        onOpenChange={setItemFormOpen}
        item={editingItem}
        folders={folders}
        onSave={handleSaveItem}
      />

      <FolderFormDialog
        open={folderFormOpen}
        onOpenChange={setFolderFormOpen}
        folder={editingFolder}
        folders={folders}
        onSave={handleSaveFolder}
      />

      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Item"
        description={`Are you sure you want to delete "${itemToDelete?.name}"? This action cannot be undone.`}
        onConfirm={handleConfirmDelete}
      />

      <DeleteDialog
        open={folderDeleteDialogOpen}
        onOpenChange={setFolderDeleteDialogOpen}
        title="Delete folder"
        description={
          folderToDelete
            ? `Are you sure you want to delete "${folderToDelete.name}"? Items in this folder will be moved to no folder.`
            : ""
        }
        onConfirm={handleConfirmDeleteFolder}
      />

      <DashboardFolderDrawer
        open={folderDrawerOpen}
        onOpenChange={setFolderDrawerOpen}
        folders={folders}
        appliedSelection={dashboardFolderIds}
        onApply={setDashboardFolderIds}
      />
    </AppShell>
  )
}
