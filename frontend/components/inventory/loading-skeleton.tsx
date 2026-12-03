"use client"

import { AppShell } from "./app-shell"
import { Skeleton } from "@/components/ui/skeleton"

/**
 * Loading state shaped like the app shell: sidebar + top bar + content.
 */
export function LoadingSkeleton() {
  return (
    <AppShell>
      {/* Sidebar skeleton */}
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-sidebar flex-col border-e border-border bg-sidebar lg:flex">
        <div className="flex h-topbar items-center gap-2 px-5">
          <Skeleton className="size-7 rounded-nav" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="flex-1 space-y-1 px-3 pt-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-9 w-full rounded-nav" />
          ))}
        </div>
      </aside>

      {/* Main column skeleton */}
      <main className="flex min-w-0 flex-1 flex-col lg:ms-sidebar" aria-busy="true" aria-label="Loading">
        <div className="flex h-topbar items-center gap-3 px-4 lg:px-8">
          <Skeleton className="h-10 flex-1 rounded-control lg:max-w-3xl" />
          <Skeleton className="ms-auto h-10 w-28 rounded-full" />
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="size-10 rounded-full" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-6 px-4 pb-6 pt-2 lg:px-8">
          <Skeleton className="h-7 w-48" />
          <div className="grid gap-5 lg:grid-cols-3">
            <Skeleton className="h-72 rounded-card lg:col-span-2" />
            <Skeleton className="h-72 rounded-card" />
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-40 rounded-card" />
            ))}
          </div>
        </div>
      </main>
    </AppShell>
  )
}
