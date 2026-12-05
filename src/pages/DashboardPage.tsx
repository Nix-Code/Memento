import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowRight,
  Bell,
  Calendar,
  Heart,
  MapPin,
  Palette,
  Plus,
  Quote,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { SignedImage } from '@/components/SignedImage'
import { PersonCard } from '@/components/PersonCard'
import { PersonFormDialog } from '@/components/PersonFormDialog'
import { MemoryMap } from '@/components/MemoryMap'
import { QueryErrorState } from '@/components/QueryErrorState'
import { useAuth } from '@/contexts/AuthContext'
import { fetchDashboardSummary } from '@/services/dashboard'
import { deletePerson, updatePerson } from '@/services/people'
import { formatErrorMessage, nextOccurrenceDate } from '@/lib/utils'
import type { Person } from '@/types/database'

export function DashboardPage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [addOpen, setAddOpen] = useState(false)
  const [editingPerson, setEditingPerson] = useState<Person | null>(null)

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Friend'

  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary', user?.id],
    queryFn: fetchDashboardSummary,
    enabled: Boolean(user),
  })

  const toggleFavMutation = useMutation({
    mutationFn: (person: Person) => updatePerson(person.id, { is_favorite: !person.is_favorite }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      queryClient.invalidateQueries({ queryKey: ['people'] })
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const archiveMutation = useMutation({
    mutationFn: (person: Person) => updatePerson(person.id, { is_archived: !person.is_archived }),
    onSuccess: (_, person) => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      queryClient.invalidateQueries({ queryKey: ['people'] })
      toast.success(`${person.full_name} archived.`)
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (personId: string) => deletePerson(personId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      queryClient.invalidateQueries({ queryKey: ['people'] })
      toast.success('Person removed.')
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const data = summaryQuery.data
  const nextBirthday = data?.upcomingBirthdays[0] ?? data?.allUpcomingDates[0] ?? null
  const firstPerson = data?.recentPeople[0] ?? null

  const mapMarkers = (data?.recentMeetingsWithCoords ?? []).map((m) => ({
    id: m.id,
    title: m.location_name,
    subtitle: m.people?.full_name ? `With ${m.people.full_name}` : m.event_name,
    dateLabel: format(new Date(`${m.met_at}T00:00:00`), 'MMM d, yyyy'),
    latitude: m.latitude,
    longitude: m.longitude,
    onSelect: () => {
      if (m.person_id) navigate(`/people/${m.person_id}`)
    },
  }))

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Hero Header matching Memento visual reference */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-forest-700">
            Welcome back, {displayName}
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-ink-900 leading-[1.08]">
            Your people,{' '}
            <span className="relative inline-block">
              remembered.
              <span
                aria-hidden="true"
                className="absolute left-0 right-0 -bottom-1 h-1.5 rounded-full bg-forest-200/80 -z-10"
              />
            </span>
          </h1>
          <p className="text-sm sm:text-base text-ink-500">
            Keep the details that make every connection meaningful.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {/* Subtle decorative polaroid stack */}
          <div className="hidden xl:flex items-center -space-x-4 mr-2" aria-hidden="true">
            <div className="h-18 w-16 rounded-xl bg-white p-1.5 shadow-md border border-cream-300 -rotate-6">
              <div className="h-11 w-full rounded-lg bg-gradient-to-br from-forest-200 to-forest-500/40" />
            </div>
            <div className="h-18 w-16 rounded-xl bg-white p-1.5 shadow-md border border-cream-300 rotate-6">
              <div className="h-11 w-full rounded-lg bg-gradient-to-br from-[#EFE2D1] to-[#D4E3D4]" />
            </div>
          </div>

          <Button size="lg" onClick={() => setAddOpen(true)} className="shadow-sm">
            <Plus className="h-4 w-4" />
            Add person
          </Button>
        </div>
      </div>

      {summaryQuery.isError && (
        <QueryErrorState
          error={summaryQuery.error}
          onRetry={() => summaryQuery.refetch()}
          title="Could not load your dashboard"
        />
      )}

      {/* Stat Cards */}
      {summaryQuery.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link to="/people" className="block group">
            <Card className="transition-all group-hover:shadow-md group-hover:border-forest-500/35">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-forest-100 text-forest-900 flex items-center justify-center shrink-0">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-ink-900 tabular-nums leading-none">
                    {data?.totalPeople ?? 0}
                  </p>
                  <p className="text-sm text-ink-500 mt-1">People saved</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/calendar" className="block group">
            <Card className="transition-all group-hover:shadow-md group-hover:border-forest-500/35">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-[#F9EEDB] text-[#9A6316] flex items-center justify-center shrink-0">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-ink-900 tabular-nums leading-none">
                    {data?.upcomingBirthdays.length ?? 0}
                  </p>
                  <p className="text-sm text-ink-500 mt-1">Upcoming birthdays</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/memories" className="block group">
            <Card className="transition-all group-hover:shadow-md group-hover:border-forest-500/35">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-[#ECE8FA] text-[#5E45A6] flex items-center justify-center shrink-0">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-ink-900 tabular-nums leading-none">
                    {data?.recentMemories.length ?? 0}
                  </p>
                  <p className="text-sm text-ink-500 mt-1">Recent memories</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      )}

      {/* Empty State when user has 0 people */}
      {!summaryQuery.isLoading && (data?.totalPeople ?? 0) === 0 ? (
        <Card className="border-dashed border-2 border-cream-300 bg-white/80">
          <CardContent className="p-10 text-center max-w-lg mx-auto space-y-4">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-forest-100 text-forest-900 flex items-center justify-center">
              <UserPlus className="h-6 w-6" />
            </div>
            <h2 className="font-serif text-2xl font-semibold text-ink-900">
              Start your memory directory
            </h2>
            <p className="text-sm text-ink-500 leading-relaxed">
              Add the first person you want to remember—a new colleague, an old friend, or someone
              you just met at a coffee shop. Save where you met, what you talked about, and details
              for next time.
            </p>
            <Button size="lg" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              Add your first person
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Main Grid: Recently Added/Remembered + Memory Map */}
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
            {/* Recently Added People */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold text-ink-900">
                  Recently added
                </h2>
                <Link
                  to="/people"
                  className="inline-flex items-center gap-1 text-sm font-medium text-forest-900 hover:underline"
                >
                  View all
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {summaryQuery.isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-68 rounded-2xl" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(data?.recentPeople ?? []).map((person) => (
                    <PersonCard
                      key={person.id}
                      person={person}
                      hideTraits={profile?.privacy_hide_sensitive_traits}
                      onEdit={(p) => setEditingPerson(p)}
                      onToggleFavorite={(p) => toggleFavMutation.mutate(p)}
                      onToggleArchive={(p) => archiveMutation.mutate(p)}
                      onDelete={(p) => deleteMutation.mutate(p.id)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Memory Map Card */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-ink-900 flex items-center gap-2">
                  <MapPin className="h-4.5 w-4.5 text-forest-900" />
                  Memory map
                </h2>
                <Link
                  to="/places"
                  className="inline-flex items-center gap-1 text-sm font-medium text-forest-900 hover:underline"
                >
                  View all
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <Card className="p-2.5">
                <MemoryMap markers={mapMarkers} heightClass="h-64" />
              </Card>
            </section>
          </div>

          {/* Bottom Row: Next up Birthday Banner + Quick Details & Recent Memories */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6">
            {/* Next Up / Upcoming Birthday */}
            <div className="space-y-4">
              {nextBirthday ? (
                <div className="rounded-2xl border border-forest-200 bg-forest-100/75 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <SignedImage
                      path={nextBirthday.people?.main_photo_path}
                      alt={nextBirthday.people?.full_name || nextBirthday.label}
                      fallbackName={nextBirthday.people?.full_name || 'M'}
                      className="h-14 w-14 rounded-full border-2 border-white shadow-xs shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-900">
                        <Calendar className="h-3.5 w-3.5" />
                        Next up
                      </span>
                      <p className="font-serif text-lg font-semibold text-ink-900 truncate mt-0.5">
                        {nextBirthday.people?.full_name}&apos;s {nextBirthday.label}
                      </p>
                      <p className="text-xs text-ink-500 mt-0.5">
                        {format(
                          nextOccurrenceDate(nextBirthday.date_value, nextBirthday.recurring),
                          'MMM d, yyyy',
                        )}{' '}
                        &bull;{' '}
                        {nextBirthday.daysUntil === 0
                          ? 'Today'
                          : `${nextBirthday.daysUntil} day${nextBirthday.daysUntil === 1 ? '' : 's'} left`}
                      </p>
                    </div>
                  </div>
                  <Button asChild variant="outline" size="sm" className="shrink-0 bg-white">
                    <Link to={`/people/${nextBirthday.person_id}`}>
                      <Bell className="h-3.5 w-3.5 text-forest-800" />
                      View details
                    </Link>
                  </Button>
                </div>
              ) : (
                <Card>
                  <CardContent className="p-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-serif text-lg font-semibold text-ink-900">
                        No upcoming birthdays yet
                      </p>
                      <p className="text-xs text-ink-500 mt-1">
                        Add birthdays or anniversaries inside any person&apos;s profile to see
                        countdowns here.
                      </p>
                    </div>
                    <Button asChild variant="outline" size="sm">
                      <Link to="/calendar">Open calendar</Link>
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Recent Memories Feed */}
              <Card>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg font-semibold text-ink-900">
                      Recent memories
                    </h3>
                    <Link
                      to="/memories"
                      className="text-xs font-medium text-forest-900 hover:underline"
                    >
                      Timeline &rarr;
                    </Link>
                  </div>

                  {data && data.recentMemories.length > 0 ? (
                    <div className="space-y-2.5">
                      {data.recentMemories.slice(0, 3).map((mem) => (
                        <Link
                          key={mem.id}
                          to={`/people/${mem.person_id}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-cream-200 bg-cream-50/70 p-3 hover:bg-cream-100 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink-900 truncate">{mem.title}</p>
                            <p className="text-xs text-ink-500 truncate mt-0.5">
                              {mem.people?.full_name}
                              {mem.location_name ? ` • ${mem.location_name}` : ''}
                            </p>
                          </div>
                          <span className="text-[11px] text-ink-400 shrink-0">
                            {format(new Date(`${mem.memory_date}T00:00:00`), 'MMM d')}
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-ink-500 py-2">
                      Capture a memorable moment on any profile or from the Memories page.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Quick Details & Memorable Quote Card */}
            <Card>
              <CardContent className="p-5 h-full flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-semibold text-ink-900 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#D8963B]" />
                    Quick details
                  </h3>
                  {firstPerson && (
                    <Link
                      to={`/people/${firstPerson.id}`}
                      className="text-xs font-medium text-forest-900 hover:underline"
                    >
                      {firstPerson.full_name}
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="space-y-2.5 text-xs">
                    {data?.featuredPreferences && data.featuredPreferences.length > 0 ? (
                      data.featuredPreferences.slice(0, 3).map((pref) => (
                        <div key={pref.id} className="flex items-center gap-2 text-ink-700">
                          {pref.category === 'color' ? (
                            <Palette className="h-3.5 w-3.5 text-forest-700 shrink-0" />
                          ) : (
                            <Heart className="h-3.5 w-3.5 text-[#C94A38] shrink-0" />
                          )}
                          <span className="truncate">
                            <span className="font-semibold">{pref.label}:</span> {pref.value}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-ink-500">
                        Add favorite foods, colors, or hobbies to surface quick reminders here.
                      </p>
                    )}
                    {firstPerson?.last_met_location && (
                      <div className="flex items-center gap-2 text-ink-700">
                        <MapPin className="h-3.5 w-3.5 text-forest-700 shrink-0" />
                        <span className="truncate">
                          <span className="font-semibold">Last seen:</span>{' '}
                          {firstPerson.last_met_location}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl bg-cream-100 border border-cream-200 p-4">
                    <Quote className="h-4 w-4 text-forest-700/60 mb-1.5" />
                    {data?.featuredQuote ? (
                      <>
                        <p className="font-serif italic text-sm text-ink-900 leading-relaxed">
                          &ldquo;{data.featuredQuote.quote}&rdquo;
                        </p>
                        <p className="text-xs text-ink-500 mt-2">
                          &mdash; {data.featuredQuote.personName}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-ink-500 leading-relaxed">
                        Save memorable quotes inside conversation notes to revisit them here.
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <PersonFormDialog open={addOpen} onOpenChange={setAddOpen} />
      <PersonFormDialog
        open={Boolean(editingPerson)}
        onOpenChange={(open) => {
          if (!open) setEditingPerson(null)
        }}
        person={editingPerson}
      />
    </div>
  )
}
