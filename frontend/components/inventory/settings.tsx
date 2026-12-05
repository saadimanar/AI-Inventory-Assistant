"use client"

import { useState, useEffect, useSyncExternalStore } from "react"
import { useTheme } from "next-themes"
import { Moon, Sun, Monitor, Download, Upload, LogIn, LogOut } from "lucide-react"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { clearChatSearchStorageForSignOut } from "@/lib/use-chat-search"
import {
  fetchSessionUserId,
  getCurrentUserDisplayName,
  clearSession,
} from "@/lib/inventory-store"
import { useRouter } from "next/navigation"

const THEMES = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
] as const

// Notification preferences aren't stored anywhere yet, so they are shown as
// disabled "coming soon" options rather than switches that do nothing.
const NOTIFICATIONS = [
  { id: "lowStock", label: "Low stock alerts", hint: "Get notified when items are running low" },
  { id: "email", label: "Email notifications", hint: "Receive alerts by email" },
  { id: "browser", label: "Browser notifications", hint: "Show browser push notifications" },
] as const

const subscribeNoop = () => () => {}

function SoonBadge() {
  return <span className="rounded-full border border-border px-2 py-0.5 text-section text-muted-foreground">Coming soon</span>
}

export function Settings() {
  const { theme, setTheme } = useTheme()
  // next-themes only knows the theme on the client; avoid a hydration mismatch
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false)
  const [userId, setUserId] = useState<string | null>(null)
  const [displayName, setDisplayName] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    Promise.all([fetchSessionUserId(), getCurrentUserDisplayName()])
      .then(([id, name]) => {
        setUserId(id)
        setDisplayName(name)
      })
      .finally(() => setLoading(false))
  }, [])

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

  const handleSignIn = () => {
    router.push("/auth/login")
  }

  return (
    <div className="max-w-2xl space-y-5">
      {/* Account */}
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Your sign-in details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading account">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : userId ? (
            <>
              <dl>
                <div className="flex min-h-10 items-center justify-between gap-4 border-b border-border">
                  <dt className="text-label text-muted-foreground">Name</dt>
                  <dd className="truncate text-body text-foreground">{displayName ?? "Signed in"}</dd>
                </div>
                <div className="flex min-h-10 items-center justify-between gap-4">
                  <dt className="text-label text-muted-foreground">User ID</dt>
                  <dd className="max-w-48 truncate font-mono text-label text-muted-foreground" title={userId}>
                    {userId}
                  </dd>
                </div>
              </dl>
              <Button variant="outline" onClick={handleSignOut}>
                <LogOut className="size-4" />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <p className="text-body text-muted-foreground">You’re not signed in. Sign in to sync your data across devices.</p>
              <Button onClick={handleSignIn}>
                <LogIn className="size-4" />
                Sign in
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle id="appearance-title">Appearance</CardTitle>
          <CardDescription>Choose how the app looks on this device</CardDescription>
        </CardHeader>
        <CardContent>
          <div role="radiogroup" aria-labelledby="appearance-title" className="grid grid-cols-3 gap-3">
            {THEMES.map((t) => {
              const selected = mounted && theme === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTheme(t.id)}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-control border p-4 text-body",
                    selected ? "border-primary bg-accent-soft text-foreground" : "border-border text-muted-foreground hover:bg-hover hover:text-foreground"
                  )}
                >
                  <t.icon className={cn("size-4", selected && "text-primary")} />
                  {t.label}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
          <CardDescription>How you want to be notified</CardDescription>
          <CardAction>
            <SoonBadge />
          </CardAction>
        </CardHeader>
        <CardContent>
          {NOTIFICATIONS.map((n, i) => (
            <div key={n.id} className={cn("flex items-center justify-between gap-4 py-3", i > 0 && "border-t border-border")}>
              <div className="min-w-0">
                <Label htmlFor={`notify-${n.id}`} className="text-body font-normal text-foreground">
                  {n.label}
                </Label>
                <p className="text-label text-muted-foreground">{n.hint}</p>
              </div>
              <Switch id={`notify-${n.id}`} checked={false} disabled aria-describedby="notifications-soon" />
            </div>
          ))}
          <p id="notifications-soon" className="sr-only">Notification settings are coming soon.</p>
        </CardContent>
      </Card>

      {/* Data */}
      <Card>
        <CardHeader>
          <CardTitle>Data</CardTitle>
          <CardDescription>Export or import your inventory as CSV</CardDescription>
          <CardAction>
            <SoonBadge />
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <Button variant="outline" disabled className="flex-1">
            <Download className="size-4" />
            Export CSV
          </Button>
          <Button variant="outline" disabled className="flex-1">
            <Upload className="size-4" />
            Import CSV
          </Button>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader>
          <CardTitle>About</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="flex min-h-10 items-center justify-between">
            <dt className="text-label text-muted-foreground">Version</dt>
            <dd className="text-body tabular-nums text-foreground">1.0.0</dd>
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}
