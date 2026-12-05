import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatErrorMessage } from '@/lib/utils'

interface QueryErrorStateProps {
  error: unknown
  onRetry?: () => void
  title?: string
}

export function QueryErrorState({
  error,
  onRetry,
  title = 'Unable to load this section',
}: QueryErrorStateProps) {
  return (
    <Card className="border-[#EBD4CF] bg-[#FDF8F6]">
      <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-[#F8E2DD] p-2 text-[#A73528] shrink-0">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <p className="font-medium text-ink-900">{title}</p>
            <p className="text-sm text-ink-500 mt-0.5">{formatErrorMessage(error)}</p>
          </div>
        </div>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
