"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface ShellState {
  /** Sidebar drawer below lg */
  mobileNavOpen: boolean
  setMobileNavOpen: (open: boolean) => void
  /** ⌘K search dialog */
  searchOpen: boolean
  setSearchOpen: (open: boolean) => void
  /** Open search: the ⌘K dialog, or focus the page input on /ai-search */
  openSearch: () => void
  searchTarget: SearchTarget
}

/** "dialog" = ⌘K opens the command dialog; "page" = focus the page input (used on /ai-search). */
export type SearchTarget = "dialog" | "page"
export const PAGE_SEARCH_INPUT_ID = "ai-search-input"

const ShellContext = createContext<ShellState | null>(null)

/** Shell UI state shared by Sidebar and TopBar. Falls back to inert state outside AppShell. */
export function useShell(): ShellState {
  const ctx = useContext(ShellContext)
  return (
    ctx ?? {
      mobileNavOpen: false,
      setMobileNavOpen: () => {},
      searchOpen: false,
      setSearchOpen: () => {},
      openSearch: () => {},
      searchTarget: "dialog",
    }
  )
}

interface AppShellProps {
  children: React.ReactNode
  className?: string
  searchTarget?: SearchTarget
}

/**
 * Root layout shell: flex row, full height, no horizontal overflow.
 * Contains Sidebar + main column (TopBar + page). Owns shell UI state and the
 * global ⌘K / Ctrl+K shortcut. RTL-safe.
 */
export function AppShell({ children, className, searchTarget = "dialog" }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const openSearch = useCallback(() => {
    if (searchTarget === "page") {
      document.getElementById(PAGE_SEARCH_INPUT_ID)?.focus()
    } else {
      setSearchOpen(true)
    }
  }, [searchTarget])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        if (searchTarget === "page") openSearch()
        else setSearchOpen((open) => !open)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [openSearch, searchTarget])

  const value = useMemo(
    () => ({ mobileNavOpen, setMobileNavOpen, searchOpen, setSearchOpen, openSearch, searchTarget }),
    [mobileNavOpen, searchOpen, openSearch, searchTarget]
  )

  return (
    <ShellContext.Provider value={value}>
      <TooltipProvider>
        <div className={cn("flex min-h-screen min-w-0 overflow-x-hidden bg-background", className)}>
          {children}
        </div>
      </TooltipProvider>
    </ShellContext.Provider>
  )
}
