import { useQuery } from '@tanstack/react-query'
import { getSignedPhotoUrl } from '@/services/storage'
import { cn, getInitials } from '@/lib/utils'

interface SignedImageProps {
  path: string | null | undefined
  alt: string
  fallbackName?: string
  className?: string
  fallbackClassName?: string
}

export function SignedImage({
  path,
  alt,
  fallbackName,
  className,
  fallbackClassName,
}: SignedImageProps) {
  const { data: url, isLoading } = useQuery({
    queryKey: ['signed-photo', path],
    queryFn: () => getSignedPhotoUrl(path),
    enabled: Boolean(path),
    staleTime: 1000 * 60 * 45, // 45 minutes (signed URL valid 60 mins)
    retry: 1,
  })

  if (!path) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-forest-100 text-forest-900 font-serif font-semibold',
          className,
          fallbackClassName,
        )}
        aria-label={alt}
      >
        {getInitials(fallbackName || alt)}
      </div>
    )
  }

  if (isLoading || !url) {
    return (
      <div
        className={cn(
          'animate-pulse bg-cream-200 flex items-center justify-center text-ink-400',
          className,
        )}
        aria-label={alt}
      />
    )
  }

  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn('object-cover', className)}
    />
  )
}
