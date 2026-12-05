import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Heart,
  LayoutGrid,
  List,
  Plus,
  Search,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { PersonCard } from '@/components/PersonCard'
import { PersonFormDialog } from '@/components/PersonFormDialog'
import { QueryErrorState } from '@/components/QueryErrorState'
import { useAuth } from '@/contexts/AuthContext'
import { deletePerson, listAllTags, listPeople, updatePerson } from '@/services/people'
import { cn, formatErrorMessage } from '@/lib/utils'
import type { Person } from '@/types/database'

const PAGE_SIZE = 12

export function PeoplePage() {
  const { user, profile } = useAuth()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [sortBy, setSortBy] = useState<'recent' | 'name' | 'last_met'>('recent')
  const [filterMode, setFilterMode] = useState<'active' | 'favorites' | 'archived'>('active')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [page, setPage] = useState(1)

  const [formOpen, setFormOpen] = useState(false)
  const [editingPerson, setEditingPerson] = useState<Person | null>(null)
  const [deletingPerson, setDeletingPerson] = useState<Person | null>(null)

  const peopleQuery = useQuery({
    queryKey: ['people', { search, selectedTag, sortBy, filterMode, page }],
    queryFn: () =>
      listPeople({
        search,
        tag: selectedTag,
        sortBy,
        filterMode,
        page,
        pageSize: PAGE_SIZE,
      }),
    enabled: Boolean(user),
    placeholderData: (prev) => prev,
  })

  const tagsQuery = useQuery({
    queryKey: ['people-tags', user?.id],
    queryFn: listAllTags,
    enabled: Boolean(user),
    staleTime: 1000 * 60 * 3,
  })

  const toggleFavMutation = useMutation({
    mutationFn: (person: Person) => updatePerson(person.id, { is_favorite: !person.is_favorite }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['people'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const toggleArchiveMutation = useMutation({
    mutationFn: (person: Person) => updatePerson(person.id, { is_archived: !person.is_archived }),
    onSuccess: (_, person) => {
      queryClient.invalidateQueries({ queryKey: ['people'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      toast.success(person.is_archived ? `${person.full_name} restored.` : `${person.full_name} archived.`)
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (personId: string) => deletePerson(personId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['people'] })
      queryClient.invalidateQueries({ queryKey: ['people-light'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      toast.success('Person deleted.')
      setDeletingPerson(null)
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const totalCount = peopleQuery.data?.totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const people = peopleQuery.data?.items ?? []

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900">People</h1>
          <p className="text-sm text-ink-500 mt-1">
            Your private directory of connections, visual cues, and shared moments.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingPerson(null)
            setFormOpen(true)
          }}
        >
          <Plus className="h-4 w-4" />
          Add person
        </Button>
      </div>

      {/* Controls Bar */}
      <div className="rounded-2xl border border-cream-300/80 bg-white p-4 space-y-3 shadow-2xs">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-ink-400 absolute left-3.5 top-3" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Filter by name, nickname, place, or note..."
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Active / Favorites / Archived tabs */}
            <div className="inline-flex rounded-xl bg-cream-100 p-1 border border-cream-200">
              <button
                type="button"
                onClick={() => {
                  setFilterMode('active')
                  setPage(1)
                }}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5',
                  filterMode === 'active' ? 'bg-white text-forest-900 shadow-2xs' : 'text-ink-500',
                )}
              >
                <Users className="h-3.5 w-3.5" />
                Active
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilterMode('favorites')
                  setPage(1)
                }}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5',
                  filterMode === 'favorites'
                    ? 'bg-white text-forest-900 shadow-2xs'
                    : 'text-ink-500',
                )}
              >
                <Heart className="h-3.5 w-3.5" />
                Favorites
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilterMode('archived')
                  setPage(1)
                }}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5',
                  filterMode === 'archived'
                    ? 'bg-white text-forest-900 shadow-2xs'
                    : 'text-ink-500',
                )}
              >
                <Archive className="h-3.5 w-3.5" />
                Archived
              </button>
            </div>

            {/* Sort */}
            <Select
              value={sortBy}
              onValueChange={(val) => {
                setSortBy(val as 'recent' | 'name' | 'last_met')
                setPage(1)
              }}
            >
              <SelectTrigger className="w-40 h-9 text-xs">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Recently added</SelectItem>
                <SelectItem value="name">Name (A–Z)</SelectItem>
                <SelectItem value="last_met">Last met date</SelectItem>
              </SelectContent>
            </Select>

            {/* Grid / List Toggle */}
            <div className="inline-flex rounded-xl border border-cream-300 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={cn(
                  'rounded-lg p-1.5 cursor-pointer transition-colors',
                  viewMode === 'grid' ? 'bg-forest-100 text-forest-900' : 'text-ink-400',
                )}
                aria-label="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  'rounded-lg p-1.5 cursor-pointer transition-colors',
                  viewMode === 'list' ? 'bg-forest-100 text-forest-900' : 'text-ink-400',
                )}
                aria-label="List view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Tag Filter Pills */}
        {tagsQuery.data && tagsQuery.data.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-cream-200/80">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400 mr-1">
              Tags:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedTag(null)
                setPage(1)
              }}
              className={cn(
                'rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer',
                selectedTag === null
                  ? 'bg-forest-900 text-cream-50'
                  : 'bg-cream-100 text-ink-700 hover:bg-cream-200',
              )}
            >
              All
            </button>
            {tagsQuery.data.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setSelectedTag(selectedTag === tag ? null : tag)
                  setPage(1)
                }}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer',
                  selectedTag === tag
                    ? 'bg-forest-900 text-cream-50'
                    : 'bg-cream-100 text-ink-700 hover:bg-cream-200',
                )}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      {peopleQuery.isError ? (
        <QueryErrorState error={peopleQuery.error} onRetry={() => peopleQuery.refetch()} />
      ) : peopleQuery.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton key={idx} className="h-72 rounded-2xl" />
          ))}
        </div>
      ) : people.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-cream-300 bg-white/80 p-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-forest-100 text-forest-900 flex items-center justify-center mb-3">
            <Users className="h-5 w-5" />
          </div>
          <h2 className="font-serif text-xl font-semibold text-ink-900">
            {search || selectedTag || filterMode !== 'active'
              ? 'No people match these filters'
              : 'No people saved yet'}
          </h2>
          <p className="text-sm text-ink-500 mt-1 max-w-md mx-auto">
            {search || selectedTag || filterMode !== 'active'
              ? 'Try clearing your search or switching tabs.'
              : 'Add someone you want to remember to begin building your personal directory.'}
          </p>
          {!search && !selectedTag && filterMode === 'active' && (
            <Button
              className="mt-5"
              onClick={() => {
                setEditingPerson(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Add your first person
            </Button>
          )}
        </div>
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {people.map((person) => (
                <PersonCard
                  key={person.id}
                  person={person}
                  hideTraits={profile?.privacy_hide_sensitive_traits}
                  layout="grid"
                  onEdit={(p) => {
                    setEditingPerson(p)
                    setFormOpen(true)
                  }}
                  onToggleFavorite={(p) => toggleFavMutation.mutate(p)}
                  onToggleArchive={(p) => toggleArchiveMutation.mutate(p)}
                  onDelete={(p) => setDeletingPerson(p)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {people.map((person) => (
                <PersonCard
                  key={person.id}
                  person={person}
                  hideTraits={profile?.privacy_hide_sensitive_traits}
                  layout="list"
                  onEdit={(p) => {
                    setEditingPerson(p)
                    setFormOpen(true)
                  }}
                  onToggleFavorite={(p) => toggleFavMutation.mutate(p)}
                  onToggleArchive={(p) => toggleArchiveMutation.mutate(p)}
                  onDelete={(p) => setDeletingPerson(p)}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-ink-500">
                Showing page {page} of {totalPages} ({totalCount} total)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <PersonFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingPerson(null)
        }}
        person={editingPerson}
      />

      <AlertDialog
        open={Boolean(deletingPerson)}
        onOpenChange={(open) => {
          if (!open) setDeletingPerson(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deletingPerson?.full_name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes their profile, notes, preferences, meetings, and saved
              dates. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingPerson) deleteMutation.mutate(deletingPerson.id)
              }}
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
