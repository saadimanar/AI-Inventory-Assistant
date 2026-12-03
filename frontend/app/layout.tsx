import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Inter } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'

// Variable font: the design uses 400/500 only. Leftover 600/700 classes are
// removed in the component steps; until then they render with real weights.
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'Inventory - Business Inventory Management',
  description: 'A powerful inventory management platform for businesses. Track items, organize with folders, set stock alerts, and manage your inventory efficiently.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`} suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange={false}>
          {children}
        </ThemeProvider>
        <Toaster
          theme="system"
          position="bottom-right"
          toastOptions={{
            classNames: {
              toast: "rounded-xl border border-border bg-card shadow-[var(--mac-shadow-md)]",
              title: "text-foreground font-medium",
              description: "text-muted-foreground text-sm",
            },
          }}
        />
        <Analytics />
      </body>
    </html>
  )
}
