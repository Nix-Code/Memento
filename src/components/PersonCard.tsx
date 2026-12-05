import { Link } from 'react-router-dom'
import {
  Archive,
  ArchiveRestore,
  Clock,
  Edit3,
  Heart,
  MapPin,
  MoreVertical,
  Trash2,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { SignedImage } from '@/components/SignedImage'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn, getTagColorClass } from '@/lib/utils'
import type { Person } from '@/types/database'

interface PersonCardProps {
  person: Person
  hideTraits?: boolean
  layout?: 'grid' | 'list'
  onEdit?: (person: Person) => void
  onToggleFavorite?: (person: Person) => void
  onToggleArchive?: (person: Person) => void
  onDelete?: (person: Person) => void
}

export function PersonCard({
  person,
  hideTraits = false,
  layout = 'grid',
  onEdit,
  onToggleFavorite,
  onToggleArchive,
  onDelete,
}: PersonCardProps) {
  const firstTrait = !hideTraits ? person.physical_traits?.[0] : null
  const lastMetLabel = person.last_met_at
    ? formatDistanceToNow(new Date(`${person.last_met_at}T00:00:00`), { addSuffix: true })
    : null

  const ActionMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="rounded-lg p-1.5 text-ink-400 hover:bg-cream-200 hover:text-ink-900 transition-colors cursor-pointer"
          aria-label={`Actions for ${person.full_name}`}
        >
          <MoreVertical className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {onEdit && (
          <DropdownMenuItem onClick={() => onEdit(person)}>
            <Edit3 className="h-4 w-4 text-ink-500" />
            Edit person
          </DropdownMenuItem>
        )}
        {onToggleFavorite && (
          <DropdownMenuItem onClick={() => onToggleFavorite(person)}>
            <Heart
              className={cn(
                'h-4 w-4',
                person.is_favorite ? 'fill-[#D9483B] text-[#D9483B]' : 'text-ink-500',
              )}
            />
            {person.is_favorite ? 'Remove favorite' : 'Favorite'}
          </DropdownMenuItem>
        )}
        {onToggleArchive && (
          <DropdownMenuItem onClick={() => onToggleArchive(person)}>
            {person.is_archived ? (
              <>
                <ArchiveRestore className="h-4 w-4 text-ink-500" />
                Restore from archive
              </>
            ) : (
              <>
                <Archive className="h-4 w-4 text-ink-500" />
                Archive person
              </>
            )}
          </DropdownMenuItem>
        )}
        {onDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(person)}
              className="text-[#9E2D23] focus:bg-[#FDF2F0]"
            >
              <Trash2 className="h-4 w-4" />
              Delete person
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )

  if (layout === 'list') {
    return (
      <div className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-cream-300/80 bg-white p-4 shadow-2xs transition-all hover:shadow-md hover:border-forest-500/35">
        <div className="flex items-center gap-4 min-w-0">
          <Link to={`/people/${person.id}`} className="shrink-0 relative">
            <SignedImage
              path={person.main_photo_path}
              alt={person.full_name}
              fallbackName={person.full_name}
              className="h-16 w-16 rounded-2xl border border-cream-200"
            />
            {person.is_favorite && (
              <span className="absolute -top-1.5 -right-1.5 rounded-full bg-white p-1 shadow-xs border border-cream-200">
                <Heart className="h-3 w-3 fill-[#D9483B] text-[#D9483B]" />
              </span>
            )}
          </Link>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/people/${person.id}`}
                className="font-semibold text-base text-ink-900 hover:text-forest-900 transition-colors truncate"
              >
                {person.full_name}
              </Link>
              {person.nickname && (
                <span className="text-xs text-ink-400">&ldquo;{person.nickname}&rdquo;</span>
              )}
              {firstTrait && (
                <span className="rounded-full bg-forest-950/80 px-2 py-0.5 text-[10px] font-medium text-white">
                  {firstTrait}
                </span>
              )}
            </div>

            {person.short_description && (
              <p className="text-sm text-ink-500 line-clamp-1">{person.short_description}</p>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
              {person.last_met_location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-forest-700" />
                  Met at {person.last_met_location}
                </span>
              )}
              {lastMetLabel && (
                <span className="inline-flex items-center gap-1 text-ink-400">
                  <Clock className="h-3.5 w-3.5" />
                  {lastMetLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <div className="flex flex-wrap gap-1.5">
            {person.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                  getTagColorClass(tag),
                )}
              >
                {tag}
              </span>
            ))}
          </div>
          {ActionMenu}
        </div>
      </div>
    )
  }

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-cream-300/80 bg-white overflow-hidden shadow-[0_4px_18px_-6px_rgba(22,33,27,0.07)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-8px_rgba(27,56,41,0.14)]">
      <div>
        <Link to={`/people/${person.id}`} className="block relative aspect-[4/3.4] bg-forest-50 overflow-hidden">
          <SignedImage
            path={person.main_photo_path}
            alt={person.full_name}
            fallbackName={person.full_name}
            className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
            fallbackClassName="text-3xl"
          />

          {firstTrait && (
            <span className="absolute top-2.5 right-2.5 rounded-full bg-forest-950/75 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-medium text-white shadow-xs">
              {firstTrait}
            </span>
          )}

          {person.is_favorite && (
            <span
              className="absolute top-2.5 left-2.5 rounded-full bg-white/90 backdrop-blur-xs p-1.5 shadow-xs"
              title="Favorite"
            >
              <Heart className="h-3.5 w-3.5 fill-[#D9483B] text-[#D9483B]" />
            </span>
          )}
        </Link>

        <div className="p-4 pb-2">
          <div className="flex items-start justify-between gap-2">
            <Link to={`/people/${person.id}`} className="min-w-0 flex-1">
              <h3 className="font-sans text-base font-semibold text-ink-900 group-hover:text-forest-900 transition-colors truncate">
                {person.full_name}
              </h3>
            </Link>
            {ActionMenu}
          </div>

          {person.short_description && (
            <p className="mt-1 text-xs text-ink-500 line-clamp-2 leading-relaxed">
              {person.short_description}
            </p>
          )}

          <div className="mt-2.5 space-y-1 text-xs text-ink-500">
            {person.last_met_location && (
              <p className="flex items-center gap-1.5 truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-forest-700" />
                <span className="truncate">Met at {person.last_met_location}</span>
              </p>
            )}
            {lastMetLabel && (
              <p className="flex items-center gap-1.5 text-ink-400">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>{lastMetLabel}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 pb-4 pt-2 flex flex-wrap gap-1.5">
        {person.tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className={cn(
              'rounded-full px-2.5 py-0.5 text-[11px] font-medium',
              getTagColorClass(tag),
            )}
          >
            {tag}
          </span>
        ))}
        {person.tags.length > 3 && (
          <span className="rounded-full bg-cream-200 px-2 py-0.5 text-[11px] font-medium text-ink-500">
            +{person.tags.length - 3}
          </span>
        )}
      </div>
    </div>
  )
}
