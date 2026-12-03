"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowUpRight, Package, RotateCcw, Sparkles } from "lucide-react"
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useChatSearch } from "@/lib/use-chat-search"
import type { ChatSearchResultItem } from "@/lib/chat-search-types"
import type { Folder } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"
import { useShell } from "./app-shell"
import { formatCurrency } from "./format"

export const EXAMPLE_QUERIES = [
  "Items under ₪50",
  "What's running low?",
  "Show items tagged office",
  "Most expensive items",
]

interface CommandSearchProps {
  folders: Folder[]
  /** Per-user chat history namespace (null = guest bucket until auth resolves) */
  userId: string | null
}

/**
 * ⌘K dialog hosting the natural-language chat search.
 * Uses the existing useChatSearch hook unchanged; shows the latest exchange only.
 * The full conversation lives on /ai-search (same persisted history).
 */
export function CommandSearch({ folders, userId }: CommandSearchProps) {
  const router = useRouter()
  const { searchOpen, setSearchOpen } = useShell()
  const { messages, input, setInput, loading, sendMessage, clearMessages } = useChatSearch(userId)

  // Example queries: put the text in the input, then send once the hook sees it.
  const pendingQuery = useRef<string | null>(null)
  useEffect(() => {
    if (pendingQuery.current !== null && input === pendingQuery.current) {
      pendingQuery.current = null
      sendMessage()
    }
  }, [input, sendMessage])

  const ask = (query: string) => {
    pendingQuery.current = query
    setInput(query)
  }

  const lastUserIndex = messages.map((m) => m.role).lastIndexOf("user")
  const lastQuery = lastUserIndex >= 0 ? messages[lastUserIndex].content : null
  const reply = lastUserIndex >= 0 ? messages.slice(lastUserIndex + 1).find((m) => m.role === "assistant") : undefined
  const results = reply && "results" in reply ? (reply.results ?? []) : []
  // The hook reports failures as plain assistant text ending in "try again".
  const isError = Boolean(reply && /try again/i.test(reply.content) && results.length === 0)
  const showExamples = !loading && results.length === 0

  const openItem = (item: ChatSearchResultItem) => {
    setSearchOpen(false)
    router.push(`/?view=all-items&selectedItem=${encodeURIComponent(item.id)}`)
  }

  return (
    <CommandDialog
      open={searchOpen}
      onOpenChange={setSearchOpen}
      title="Search inventory"
      description="Ask about your inventory in plain language"
    >
      <Command shouldFilter={false} loop>
        <CommandInput
          value={input}
          onValueChange={setInput}
          placeholder="Search or ask about your inventory…"
          aria-label="Search or ask about your inventory"
          onKeyDown={(e) => {
            // Enter with text = run the search; empty Enter falls through to select a result.
            if (e.key === "Enter" && input.trim()) {
              e.preventDefault()
              e.stopPropagation()
              sendMessage()
            }
          }}
        />
        <CommandList>
          {lastQuery && (
            <div className="px-4 pt-3 text-label text-muted-foreground">
              Results for <span className="text-foreground">“{lastQuery}”</span>
            </div>
          )}

          {loading && (
            <div className="space-y-2 p-4" aria-busy="true" aria-label="Searching">
              <Skeleton className="h-12 w-full rounded-card" />
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="size-8 rounded-nav" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-1/3" />
                    <Skeleton className="h-3 w-1/5" />
                  </div>
                  <Skeleton className="h-3.5 w-12" />
                </div>
              ))}
            </div>
          )}

          {!loading && reply && (
            <div
              className={cn(
                "mx-4 mt-3 flex items-start gap-3 rounded-card p-3 text-body",
                isError ? "border border-border bg-background" : "bg-subtle"
              )}
              role={isError ? "alert" : "status"}
            >
              <Sparkles className={cn("mt-0.5 size-4 shrink-0", isError ? "text-destructive" : "text-primary")} aria-hidden />
              <p className="min-w-0 flex-1 whitespace-pre-wrap">{reply.content}</p>
              {isError && lastQuery && (
                <Button variant="outline" size="sm" className="shrink-0 rounded-control" onClick={() => ask(lastQuery)}>
                  <RotateCcw className="size-4" />
                  Retry
                </Button>
              )}
            </div>
          )}

          {!loading && results.length > 0 && (
            <CommandGroup heading={`Items · ${results.length}`}>
              {results.map((item) => {
                const folder = folders.find((f) => f.id === item.folderId)
                const low = item.quantity <= item.minQuantity
                return (
                  <CommandItem key={item.id} value={item.id} onSelect={() => openItem(item)} className="h-12">
                    <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-nav bg-muted">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- data URLs / user uploads
                        <img src={item.imageUrl} alt="" className="size-full object-cover" />
                      ) : (
                        <Package className="size-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-foreground">{item.name}</span>
                      <span className="flex items-center gap-1.5 truncate text-label text-muted-foreground">
                        {folder && (
                          <>
                            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: folder.color }} aria-hidden />
                            {folder.name} ·
                          </>
                        )}
                        <span className={cn("tabular-nums", low && "text-foreground")}>
                          Qty {item.quantity}
                          {low && " · low"}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 text-body tabular-nums text-foreground">{formatCurrency(item.price)}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          )}

          {showExamples && (
            <CommandGroup heading={reply ? "Try another search" : "Try asking"}>
              {EXAMPLE_QUERIES.map((q) => (
                <CommandItem key={q} value={`example:${q}`} onSelect={() => ask(q)}>
                  <Sparkles className="size-4" />
                  {q}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>

        <div className="flex items-center gap-3 border-t border-border px-4 py-2.5 text-section text-muted-foreground">
          <span className="hidden sm:inline">
            <Kbd>↵</Kbd> search · <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> navigate · <Kbd>esc</Kbd> close
          </span>
          <span className="ms-auto flex items-center gap-1">
            {messages.length > 0 && (
              <Button variant="ghost" size="sm" className="h-7 rounded-control text-label" onClick={clearMessages}>
                New search
              </Button>
            )}
            <Button variant="ghost" size="sm" className="h-7 rounded-control text-label" asChild>
              <Link href="/ai-search" onClick={() => setSearchOpen(false)}>
                Open full page
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
          </span>
        </div>
      </Command>
    </CommandDialog>
  )
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-background px-1 font-sans text-section text-muted-foreground",
        className
      )}
    >
      {children}
    </kbd>
  )
}
