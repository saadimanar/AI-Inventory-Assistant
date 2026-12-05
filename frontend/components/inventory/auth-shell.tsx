import { Package, AlertCircle } from "lucide-react"

/** Centered card used by the sign-in, sign-up and verify-email pages. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-subtle px-4 py-10">
      <div className="mb-6 flex items-center gap-2 text-body font-medium text-foreground">
        <span className="flex size-8 items-center justify-center rounded-nav bg-primary text-primary-foreground">
          <Package className="size-4" />
        </span>
        Inventory
      </div>
      <div className="w-full max-w-sm rounded-card border border-border bg-card p-6 sm:p-8">
        <h1 className="text-title font-normal text-foreground">{title}</h1>
        {subtitle && <p className="mt-1 text-label text-muted-foreground">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
      {footer && <p className="mt-6 text-label text-muted-foreground">{footer}</p>}
    </main>
  )
}

/** Inline form error (icon in danger colour, text in the text colour for contrast). */
export function AuthError({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-control border border-border bg-subtle p-3 text-label text-foreground">
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
      {message}
    </div>
  )
}
