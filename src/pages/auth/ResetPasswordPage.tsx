import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { AuthLayout } from '@/pages/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/contexts/AuthContext'
import { updatePassword } from '@/services/auth'
import { formatErrorMessage } from '@/lib/utils'

export function ResetPasswordPage() {
  const { session, isConfigured } = useAuth()
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    if (password.length < 8) {
      setErrorMsg('New password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      await updatePassword(password)
      toast.success('Password updated successfully.')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, 'Unable to update password.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password for your Memento account."
    >
      {!session ? (
        <div className="space-y-4">
          <p className="rounded-xl bg-[#FDF7EC] border border-[#E5C99B] p-4 text-sm text-[#6B4A14]">
            Open this page using the password reset link sent to your email so Supabase can verify
            your recovery session.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link to="/forgot-password">Request a new reset link</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="new-password">New password</Label>
            <div className="relative">
              <Lock className="h-4 w-4 text-ink-400 absolute left-3.5 top-3" />
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                className="pl-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-password">Confirm password</Label>
            <div className="relative">
              <Lock className="h-4 w-4 text-ink-400 absolute left-3.5 top-3" />
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                className="pl-10"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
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
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
