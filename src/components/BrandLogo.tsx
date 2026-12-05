import { cn } from '@/lib/utils'

interface BrandLogoProps {
  theme?: 'light' | 'dark'
  size?: 'sm' | 'md' | 'lg'
  className?: string
  showText?: boolean
}

export function BrandLogo({
  theme = 'light',
  size = 'md',
  className,
  showText = true,
}: BrandLogoProps) {
  const iconSizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  }

  const textSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
  }

  const strokeColor = theme === 'light' ? '#FAF8F3' : '#1B3829'
  const accentColor = theme === 'light' ? '#D4E3D4' : '#3F7358'

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 48 48"
        fill="none"
        className={cn(iconSizes[size], 'shrink-0')}
        aria-hidden="true"
      >
        <circle cx="17" cy="19" r="4.5" stroke={strokeColor} strokeWidth="2.4" />
        <circle cx="31" cy="19" r="4.5" stroke={strokeColor} strokeWidth="2.4" />
        <path
          d="M9 36C9 30.2 12.8 27 18 27C20.8 27 22.9 28.2 24 30.2C25.1 28.2 27.2 27 30 27C35.2 27 39 30.2 39 36"
          stroke={strokeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M24 11.5C25.5 9.1 28.8 9.5 29.6 11.7C30.3 13.6 27.6 15.8 24 18.6C20.4 15.8 17.7 13.6 18.4 11.7C19.2 9.5 22.5 9.1 24 11.5Z"
          fill={accentColor}
        />
      </svg>
      {showText && (
        <span
          className={cn(
            'font-serif font-semibold tracking-tight',
            textSizes[size],
            theme === 'light' ? 'text-cream-50' : 'text-forest-900',
          )}
        >
          Memento
        </span>
      )}
    </div>
  )
}
