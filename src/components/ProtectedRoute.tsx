import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Skeleton } from '@/components/ui/skeleton'
import { BrandLogo } from '@/components/BrandLogo'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Link } from 'react-router-dom'
import { KeyRound } from 'lucide-react'

export function ProtectedRoute() {
  const { user, isLoading, isConfigured } = useAuth()
  const location = useLocation()

  if (!isConfigured) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center p-6">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <div className="mb-2">
              <BrandLogo theme="dark" />
            </div>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <KeyRound className="h-5 w-5 text-forest-800" />
              Supabase configuration required
            </CardTitle>
            <CardDescription>
              Memento uses real Supabase Auth, PostgreSQL, and private Storage. Add your project
              credentials to <code className="rounded bg-cream-200 px-1.5 py-0.5 text-xs">.env</code>{' '}
              locally—or in Vercel under <strong>Project Settings → Environment Variables</strong>{' '}
              and redeploy.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <pre className="rounded-xl bg-forest-950 text-cream-100 p-4 text-xs overflow-x-auto">
              {`VITE_SUPABASE_URL=https://your-project.supabase.co\nVITE_SUPABASE_PUBLISHABLE_KEY=your-anon-or-publishable-key\nVITE_GOOGLE_MAPS_API_KEY=your-google-maps-api-key`}
            </pre>
            <div className="flex gap-3">
              <Button asChild variant="outline">
                <Link to="/">Back to landing page</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4">
          <div className="flex justify-center">
            <BrandLogo theme="dark" />
          </div>
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-10 w-2/3 mx-auto rounded-xl" />
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  return <Outlet />
}
