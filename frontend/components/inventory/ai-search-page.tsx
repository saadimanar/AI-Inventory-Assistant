"use client"

import { useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { ArrowUp, Loader2, RotateCcw, Search, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { ChatSearchResultItem } from "@/lib/chat-search-types"
import type { Folder } from "@/lib/inventory-types"
import { cn } from "@/lib/utils"
import { useChatSearch } from "@/lib/use-chat-search"
import { ChatSearchResultCard } from "./chat-search-result-card"
import { PAGE_SEARCH_INPUT_ID } from "./app-shell"
import { EXAMPLE_QUERIES } from "./command-search"

interface AiSearchPageProps {
  folders: Folder[]
  /** Per-user localStorage namespace; null = guest bucket until auth resolves. */
  userId: string | null
  onSelectItem?: (item: ChatSearchResultItem) => void
}

/** The hook reports failures as plain assistant text ending in "try again". */
const isErrorReply = (content: string) => /try again/i.test(content)

export function AiSearchPage({
  folders,
  userId,
  onSelectItem,
}: AiSearchPageProps) {
  const router = useRouter()
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const {
    messages,
    input,
    setInput,
    loading,
    sendMessage,
    clearMessages,
  } = useChatSearch(userId)

  useEffect(() => {
    if (messages.length > 0 && scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth", block: "end" })
    }
  }, [messages.length])

  // Example chips / Retry: put the text in the input, then send once the hook sees it.
  const pendingQuery = useRef<string | null>(null)
  useEffect(() => {
    if (pendingQuery.current !== null && input === pendingQuery.current) {
      pendingQuery.current = null
      sendMessage()
    }
  }, [input, sendMessage])

  const ask = useCallback(
    (query: string) => {
      pendingQuery.current = query
      setInput(query)
    },
    [setInput]
  )

  const handleSelectItem = useCallback(
    (item: ChatSearchResultItem) => {
      if (onSelectItem) {
        onSelectItem(item)
      } else {
        router.push(`/?view=all-items&selectedItem=${encodeURIComponent(item.id)}`)
      }
    },
    [onSelectItem, router]
  )

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      sendMessage()
    },
    [sendMessage]
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        sendMessage()
      }
    },
    [sendMessage]
  )

  // Auto-resize textarea up to max height
  const adjustTextareaHeight = useCallback(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = "auto"
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`
  }, [])
  useEffect(() => {
    adjustTextareaHeight()
  }, [input, adjustTextareaHeight])

  const composer = (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-2">
      <div className="flex w-full min-w-0 items-end gap-2 rounded-card border border-border bg-background py-2 pe-2 ps-3 focus-within:border-primary">
        <Search className="mb-2.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onInput={adjustTextareaHeight}
          placeholder="Ask about your inventory…"
          rows={1}
          className="max-h-[200px] min-h-9 w-full resize-none bg-transparent py-2 text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-body"
          disabled={loading}
          id={PAGE_SEARCH_INPUT_ID}
          aria-label="Message"
        />
        <Button type="submit" size="icon" className="size-9 shrink-0 rounded-full" disabled={!input.trim() || loading} aria-label="Send">
          {loading ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
        </Button>
      </div>
      <p className="hidden text-center text-section text-muted-foreground sm:block">
        Enter to send · Shift+Enter for a new line
      </p>
    </form>
  )

  const examples = (
    <div className="flex flex-wrap justify-center gap-2">
      {EXAMPLE_QUERIES.map((q) => (
        <button
          key={q}
          type="button"
          onClick={() => ask(q)}
          disabled={loading}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-label text-foreground hover:bg-hover disabled:opacity-50"
        >
          <Sparkles className="size-3.5 text-primary" aria-hidden />
          {q}
        </button>
      ))}
    </div>
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col px-4 lg:px-8">
      {/* Page header */}
      <header className="flex items-start justify-between gap-4 pb-5 pt-4 lg:pt-6">
        <div className="min-w-0">
          <h1 className="truncate text-title font-normal text-foreground">Ask AI</h1>
          <p className="mt-1 truncate text-label text-muted-foreground">Search your inventory in plain language</p>
        </div>
        {messages.length > 0 && (
          <Button type="button" variant="outline" className="shrink-0 rounded-full" onClick={clearMessages}>
            New chat
          </Button>
        )}
      </header>

      {messages.length === 0 ? (
        /* Empty state: prompt, composer, examples */
        <div className="flex flex-1 flex-col items-center justify-center pb-16">
          <div className="flex w-full max-w-2xl flex-col items-center gap-5 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft">
              <Sparkles className="size-5 text-primary" />
            </span>
            <div className="space-y-1">
              <h2 className="text-title font-normal text-foreground">What are you looking for?</h2>
              <p className="text-label text-muted-foreground">Ask by name, price, quantity, tag or folder.</p>
            </div>
            <div className="w-full">{composer}</div>
            {examples}
          </div>
        </div>
      ) : (
        <>
          {/* Conversation */}
          <div ref={scrollRef} className="mx-auto w-full max-w-3xl flex-1 space-y-6 pb-8">
            {messages.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap rounded-card bg-hover px-4 py-2.5 text-body text-foreground">
                    {m.content}
                  </p>
                </div>
              ) : (
                <AssistantReply
                  key={i}
                  content={m.content}
                  results={"results" in m ? m.results : undefined}
                  folders={folders}
                  onSelectItem={handleSelectItem}
                  // Retry the question that produced this error (only on the latest reply)
                  onRetry={
                    i === messages.length - 1 && isErrorReply(m.content) && !loading
                      ? () => {
                          const question = [...messages.slice(0, i)].reverse().find((x) => x.role === "user")
                          if (question) ask(question.content)
                        }
                      : undefined
                  }
                />
              )
            )}
            {loading && (
              <div className="space-y-3" aria-busy="true" aria-label="Searching">
                <Skeleton className="h-12 w-full rounded-card" />
                <div className="space-y-px overflow-hidden rounded-card border border-border">
                  {[0, 1, 2].map((k) => (
                    <div key={k} className="flex items-center gap-3 px-4 py-2">
                      <Skeleton className="size-10 rounded-nav" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-1/3" />
                        <Skeleton className="h-3 w-1/5" />
                      </div>
                      <Skeleton className="h-3.5 w-14" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Composer pinned to the bottom of the viewport */}
          <div className="sticky bottom-0 -mx-4 border-t border-border bg-background px-4 py-3 lg:-mx-8 lg:px-8">
            <div className="mx-auto w-full max-w-3xl">{composer}</div>
          </div>
        </>
      )}
    </div>
  )
}

function AssistantReply({
  content,
  results,
  folders,
  onSelectItem,
  onRetry,
}: {
  content: string
  results?: ChatSearchResultItem[]
  folders: Folder[]
  onSelectItem: (item: ChatSearchResultItem) => void
  onRetry?: () => void
}) {
  const error = isErrorReply(content) && !results?.length
  return (
    <div className="space-y-3">
      <div
        className={cn(
          "flex items-start gap-3 rounded-card p-3 text-body text-foreground",
          error ? "border border-border" : "bg-subtle"
        )}
        role={error ? "alert" : undefined}
      >
        <Sparkles className={cn("mt-0.5 size-4 shrink-0", error ? "text-destructive" : "text-primary")} aria-hidden />
        <p className="min-w-0 flex-1 whitespace-pre-wrap">{content}</p>
        {onRetry && (
          <Button variant="outline" size="sm" className="shrink-0" onClick={onRetry}>
            <RotateCcw className="size-4" />
            Retry
          </Button>
        )}
      </div>
      {results && results.length > 0 && (
        <section aria-label={`${results.length} matching items`}>
          <p className="mb-2 text-section text-muted-foreground">Items · {results.length}</p>
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border">
            {results.map((item) => (
              <li key={item.id}>
                <ChatSearchResultCard item={item} folders={folders} onSelect={() => onSelectItem(item)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
