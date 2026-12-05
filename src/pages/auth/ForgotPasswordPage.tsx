import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react'
import { AuthLayout } from '@/pages/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/contexts/AuthContext'
import { sendPasswordResetEmail } from '@/services/auth'
import { formatErrorMessage } from '@/lib/utils'

export function ForgotPasswordPage() {
  const { isConfigured } = useAuth()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    if (!email.trim()) return

    setSubmitting(true)
    try {
      await sendPasswordResetEmail(email)
      setSent(true)
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, 'Failed to send reset email.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email address and we'll send a password reset link."
    >
      {sent ? (
        <div className="space-y-5">
          <div className="rounded-2xl bg-forest-50 border border-forest-200 p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-forest-800 shrink-0 mt-0.5" />
            <p className="text-sm text-ink-700">
              If an account exists for <span className="font-semibold">{email}</span>, a password
              reset link has been sent. Check your inbox to continue.
            </p>
          </div>
          <Button asChild variant="outline" className="w-full">
            <Link to="/login">
              <ArrowLeft className="h-4 w-4" />
              Back to login
            </Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="forgot-email">Email</Label>
            <div className="relative">
              <Mail className="h-4 w-4 text-ink-400 absolute left-3.5 top-3" />
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="pl-10"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-xl bg-[#FDF2F0] border border-[#EBC7C1] px-3.5 py-2.5 text-xs text-[#9E2D23]">
              {errorMsg}
            </p>
          )}

          <Button type="submit" className="w-full h-11" disabled={!isConfigured || submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Send reset link
          </Button>

          <div className="text-center pt-1">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-forest-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sign in
            </Link>
          </div>
        </form>
      )}
    </AuthLayout>
  )
}
