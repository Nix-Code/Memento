import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Loader2, Mail, Lock, User, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { AuthLayout } from '@/pages/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/contexts/AuthContext'
import { signInWithGoogle, signUpWithEmail } from '@/services/auth'
import { formatErrorMessage } from '@/lib/utils'

export function SignupPage() {
  const { user, isConfigured } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false)

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.')
      return
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.')
      return
    }

    setSubmitting(true)
    try {
      const result = await signUpWithEmail({ email, password, fullName })
      if (result.session) {
        toast.success('Welcome to Memento!')
        navigate('/dashboard', { replace: true })
      } else {
        setNeedsEmailConfirm(true)
      }
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, 'Unable to create account.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleGoogleSignup() {
    setErrorMsg(null)
    setGoogleLoading(true)
    try {
      await signInWithGoogle()
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, 'Google sign-in failed.'))
      setGoogleLoading(false)
    }
  }

  if (needsEmailConfirm) {
    return (
      <AuthLayout
        title="Check your inbox"
        subtitle="We sent a confirmation link to activate your Memento journal."
      >
        <div className="space-y-5">
          <div className="rounded-2xl bg-forest-50 border border-forest-200 p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-forest-800 shrink-0 mt-0.5" />
            <p className="text-sm text-ink-700">
              Confirmation email sent to <span className="font-semibold">{email}</span>. Click the
              link in your email to sign in and open your dashboard.
            </p>
          </div>
          <Button asChild variant="outline" className="w-full">
            <Link to="/login">Return to login</Link>
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Create your journal"
      subtitle="Start keeping track of the people and moments that matter."
    >
      <div className="space-y-4">
        <Button
          type="button"
          variant="outline"
          className="w-full h-11"
          onClick={handleGoogleSignup}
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
          Sign up with Google
        </Button>

        <div className="relative flex items-center py-1">
          <Separator className="flex-1" />
          <span className="px-3 text-xs text-ink-400">or with email</span>
          <Separator className="flex-1" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="signup-name">Full name</Label>
            <div className="relative">
              <User className="h-4 w-4 text-ink-400 absolute left-3.5 top-3" />
              <Input
                id="signup-name"
                type="text"
                autoComplete="name"
                placeholder="Nishanth Kulal"
                className="pl-10"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-email">Email</Label>
            <div className="relative">
              <Mail className="h-4 w-4 text-ink-400 absolute left-3.5 top-3" />
              <Input
                id="signup-email"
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
            <Label htmlFor="signup-password">Password</Label>
            <div className="relative">
              <Lock className="h-4 w-4 text-ink-400 absolute left-3.5 top-3" />
              <Input
                id="signup-password"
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

          {errorMsg && (
            <p className="rounded-xl bg-[#FDF2F0] border border-[#EBC7C1] px-3.5 py-2.5 text-xs text-[#9E2D23]">
              {errorMsg}
            </p>
          )}

          <Button type="submit" className="w-full h-11" disabled={!isConfigured || submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Create account
          </Button>
        </form>

        <p className="text-center text-sm text-ink-500 pt-2">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-forest-900 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
