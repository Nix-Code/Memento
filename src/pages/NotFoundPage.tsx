import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrandLogo } from '@/components/BrandLogo'

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-cream-100 flex flex-col items-center justify-center p-6 text-center">
      <BrandLogo theme="dark" size="lg" className="mb-8" />
      <h1 className="font-serif text-4xl font-semibold text-ink-900">Page not found</h1>
      <p className="mt-2 text-sm text-ink-500 max-w-md">
        The memory or page you were looking for could not be found.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">
          <ArrowLeft className="h-4 w-4" />
          Back to Memento
        </Link>
      </Button>
    </div>
  )
}
