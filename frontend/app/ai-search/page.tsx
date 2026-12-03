"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/inventory/app-shell"
import { Sidebar } from "@/components/inventory/sidebar"
import { TopBar } from "@/components/inventory/top-bar"
import { AiSearchPage } from "@/components/inventory/ai-search-page"
import { LoadingSkeleton } from "@/components/inventory/loading-skeleton"
import {
  fetchSessionUserId,
  getCurrentUserDisplayName,
  getFolders,
  getLowStockItems,
} from "@/lib/inventory-store"
import { useSidebarCollapsed } from "@/lib/use-sidebar-collapsed"
import type { Folder, InventoryItem } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"
export default function AiSearchRoute() {
  const router = useRouter()
  const { isSidebarCollapsed, toggleSidebar } = useSidebarCollapsed()
  const [folders, setFolders] = useState<Folder[]>([])
  const [lowStockItems, setLowStockItems] = useState<InventoryItem[]>([])
  const [displayName, setDisplayName] = useState("User")
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    fetchSessionUserId().then(setUserId)
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([getFolders(), getLowStockItems(), getCurrentUserDisplayName()]).then(
      ([foldersData, lowStockData, name]) => {
        if (!cancelled) {
          setFolders(foldersData)
          setLowStockItems(lowStockData)
          setDisplayName(name)
        }
      }
    ).finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const handleViewChange = (view: string) => {
    // "folder" navigation is done by handleFolderSelect (it knows the folder id);
    // pushing "/?view=folder" here as well would override it.
    if (view === "ai-search" || view === "folder") return
    router.push(`/?view=${view}`)
  }

  const handleFolderSelect = (folderId: string | null) => {
    if (folderId) {
      router.push(`/?view=folder&folderId=${encodeURIComponent(folderId)}`)
    } else {
      router.push("/?view=all-items")
    }
  }

  if (loading) {
    return <LoadingSkeleton />
  }

  return (
    <AppShell searchTarget="page">
      <Sidebar
        folders={folders}
        currentView="ai-search"
        currentFolderId={null}
        lowStockCount={lowStockItems.length}
        onViewChange={handleViewChange}
        onFolderSelect={handleFolderSelect}
        onAddFolder={() => router.push("/?view=dashboard")}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleSidebar={toggleSidebar}
      />
      <main
        className={cn(
          "flex min-h-screen min-w-0 flex-1 flex-col overflow-x-hidden mac-transition",
          isSidebarCollapsed ? "lg:ms-sidebar-collapsed" : "lg:ms-sidebar"
        )}
      >
        <TopBar
          folders={folders}
          displayName={displayName}
          lowStockItems={lowStockItems}
          onOpenSettings={() => handleViewChange("settings")}
          onViewLowStock={() => handleViewChange("low-stock")}
        />
        <AiSearchPage folders={folders} userId={userId} />
      </main>
    </AppShell>
  )
}
