import * as React from 'react'
import { cn } from '@/lib/utils'

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        'flex min-h-[92px] w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm text-ink-900 shadow-2xs transition-colors placeholder:text-ink-400 focus-visible:outline-none focus-visible:border-forest-700 focus-visible:ring-2 focus-visible:ring-forest-700/15 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      ref={ref}
      {...props}
    />
  )
})
Textarea.displayName = 'Textarea'

export { Textarea }
