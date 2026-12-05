import Link from 'next/link'
import { MailCheck } from 'lucide-react'
import { AuthShell } from '@/components/inventory/auth-shell'

export default function VerifyEmailPage() {
  return (
    <AuthShell
      title="Check your email"
      footer={
        <Link href="/auth/login" className="text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft">
          <MailCheck className="size-4 text-primary" aria-hidden />
        </span>
        <p className="text-body text-muted-foreground">
          We’ve sent you a confirmation link. Open it to verify your account, then sign in.
        </p>
      </div>
    </AuthShell>
  )
}
