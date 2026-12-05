import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Lock, ShieldCheck } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { useAuth } from '@/contexts/AuthContext'

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  const { isConfigured } = useAuth()

  return (
    <div className="min-h-screen bg-cream-100 grid grid-cols-1 lg:grid-cols-[440px_1fr]">
      {/* Left forest panel */}
      <div className="hidden lg:flex flex-col justify-between bg-forest-900 text-cream-50 p-10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-forest-700/35 blur-3xl"
        />
        <div>
          <Link to="/" className="inline-block">
            <BrandLogo theme="light" size="lg" />
          </Link>
          <h2 className="mt-12 font-serif text-3xl font-semibold leading-snug">
            Your people, remembered.
          </h2>
          <p className="mt-4 text-sm text-cream-200/80 leading-relaxed">
            A calm, private place for the faces, places, conversations, and important dates that
            make every connection meaningful.
          </p>
        </div>

        <div className="relative space-y-3 rounded-2xl bg-forest-800/60 border border-forest-700/60 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-200">
            <ShieldCheck className="h-4 w-4" />
            Private by design
          </div>
          <p className="text-xs text-cream-200/85 leading-relaxed">
            Every profile, conversation note, and photo is isolated to your account with
            PostgreSQL Row Level Security and private storage.
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col justify-center px-4 py-10 sm:px-8">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden flex justify-center">
            <Link to="/">
              <BrandLogo theme="dark" size="lg" />
            </Link>
          </div>

          {!isConfigured && (
            <div className="mb-6 rounded-2xl border border-[#E5C99B] bg-[#FDF7EC] p-4 text-xs text-[#6B4A14] flex items-start gap-2.5">
              <Lock className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Supabase environment variables not set</p>
                <p className="mt-0.5">
                  Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>{' '}
                  to your local <code className="bg-white/70 px-1 rounded">.env</code> file or to
                  your hosting provider&apos;s Environment Variables (e.g. Vercel → Settings →
                  Environment Variables) and redeploy.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-3xl border border-cream-300/90 bg-white p-6 sm:p-8 shadow-[0_12px_36px_-10px_rgba(22,33,27,0.08)]">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink-900">{title}</h1>
            <p className="mt-1.5 text-sm text-ink-500">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
