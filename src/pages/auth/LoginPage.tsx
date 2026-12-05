import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Loader2, Mail, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { AuthLayout } from '@/pages/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/contexts/AuthContext'
import { signInWithEmail, signInWithGoogle } from '@/services/auth'
import { formatErrorMessage } from '@/lib/utils'

export function LoginPage() {
  const { user, isConfigured } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  if (user) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email and password.')
      return
    }
    setSubmitting(true)
    try {
      await signInWithEmail({ email, password })
      toast.success('Welcome back to Memento.')
      navigate(from, { replace: true })
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, 'Unable to sign in.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleGoogleLogin() {
    setErrorMsg(null)
    setGoogleLoading(true)
    try {
      await signInWithGoogle()
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, 'Google sign-in failed.'))
      setGoogleLoading(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to access your private memory directory.">
      <div className="space-y-4">
        <Button
          type="button"
          variant="outline"
          className="w-full h-11"
          onClick={handleGoogleLogin}
          disabled={!isConfigured || googleLoading || submitting}
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.02v3.14C3.03 21.14 7.19 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.03 14.01A7.18 7.18 0 0 1 4.65 12c0-.7.13-1.38.38-2.01V6.85H1.02A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.02 5.15l4.01-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.09 15.3 0 12 0 7.19 0 3.03 2.86 1.02 6.85l4.01 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
              />
            </svg>
          )}
          Continue with Google
        </Button>

        <div className="relative flex items-center py-1">
          <Separator className="flex-1" />
          <span className="px-3 text-xs text-ink-400">or with email</span>
          <Separator className="flex-1" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <div className="relative">
              <Mail className="h-4 w-4 text-ink-400 absolute left-3.5 top-3" />
              <Input
                id="login-email"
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

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-forest-800 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="h-4 w-4 text-ink-400 absolute left-3.5 top-3" />
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                className="pl-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
            Sign in
          </Button>
        </form>

        <p className="text-center text-sm text-ink-500 pt-2">
          New to Memento?{' '}
          <Link to="/signup" className="font-semibold text-forest-900 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
