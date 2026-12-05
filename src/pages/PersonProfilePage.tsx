import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Edit3,
  ExternalLink,
  Globe,
  Heart,
  Home,
  Image as ImageIcon,
  Link2,
  Mail,
  MapPin,
  MessageSquareQuote,
  Phone,
  Plus,
  Quote,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
import { SignedImage } from '@/components/SignedImage'
import { PersonFormDialog } from '@/components/PersonFormDialog'
import { MemoryMap } from '@/components/MemoryMap'
import { QueryErrorState } from '@/components/QueryErrorState'
import {
  AddConversationNoteDialog,
  AddImportantDateDialog,
  AddLinkDialog,
  AddMeetingDialog,
  AddPhotoDialog,
  AddPreferenceDialog,
} from '@/components/person/PersonSubModals'
import { MemoryFormDialog } from '@/components/MemoryFormDialog'
import { useAuth } from '@/contexts/AuthContext'
import {
  deleteConversationNote,
  deleteImportantDate,
  deleteMeeting,
  deletePerson,
  deletePersonLink,
  deletePersonPhotoRecord,
  deletePersonPreference,
  getPersonFullDetails,
  setPrimaryPersonPhoto,
  toggleConversationFollowUp,
  updatePerson,
} from '@/services/people'
import { deleteMemory } from '@/services/memories'
import { deletePrivatePhoto } from '@/services/storage'
import { cn, daysUntilNextOccurrence, formatErrorMessage, getTagColorClass } from '@/lib/utils'
import { formatPhoneNumber } from '@/lib/countries'
import type { Memory, PersonPhoto } from '@/types/database'

export function PersonProfilePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const queryClient = useQueryClient()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [photoModalOpen, setPhotoModalOpen] = useState(false)
  const [linkModalOpen, setLinkModalOpen] = useState(false)
  const [prefModalOpen, setPrefModalOpen] = useState(false)
  const [dateModalOpen, setDateModalOpen] = useState(false)
  const [noteModalOpen, setNoteModalOpen] = useState(false)
  const [meetingModalOpen, setMeetingModalOpen] = useState(false)
  const [memoryModalOpen, setMemoryModalOpen] = useState(false)
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null)

  const detailsQuery = useQuery({
    queryKey: ['person', id],
    queryFn: () => getPersonFullDetails(id!),
    enabled: Boolean(id),
  })

  const invalidatePerson = () => {
    queryClient.invalidateQueries({ queryKey: ['person', id] })
    queryClient.invalidateQueries({ queryKey: ['people'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
  }

  const toggleFavoriteMutation = useMutation({
    mutationFn: () => {
      const p = detailsQuery.data!.person
      return updatePerson(p.id, { is_favorite: !p.is_favorite })
    },
    onSuccess: invalidatePerson,
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const toggleArchiveMutation = useMutation({
    mutationFn: () => {
      const p = detailsQuery.data!.person
      return updatePerson(p.id, { is_archived: !p.is_archived })
    },
    onSuccess: (updated) => {
      invalidatePerson()
      toast.success(updated.is_archived ? 'Person archived.' : 'Person restored.')
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const deletePersonMutation = useMutation({
    mutationFn: () => deletePerson(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['people'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      toast.success('Person deleted.')
      navigate('/people', { replace: true })
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const setPrimaryMutation = useMutation({
    mutationFn: (photo: PersonPhoto) => setPrimaryPersonPhoto(id!, photo),
    onSuccess: () => {
      invalidatePerson()
      toast.success('Primary profile photo updated.')
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const deletePhotoMutation = useMutation({
    mutationFn: async (photo: PersonPhoto) => {
      await deletePersonPhotoRecord(photo.id)
      await deletePrivatePhoto(photo.storage_path).catch(() => {})
    },
    onSuccess: () => {
      invalidatePerson()
      toast.success('Photo removed.')
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const removeLinkMutation = useMutation({
    mutationFn: deletePersonLink,
    onSuccess: invalidatePerson,
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const removePrefMutation = useMutation({
    mutationFn: deletePersonPreference,
    onSuccess: invalidatePerson,
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const removeDateMutation = useMutation({
    mutationFn: deleteImportantDate,
    onSuccess: () => {
      invalidatePerson()
      queryClient.invalidateQueries({ queryKey: ['important-dates'] })
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const toggleFollowUpMutation = useMutation({
    mutationFn: ({ noteId, done }: { noteId: string; done: boolean }) =>
      toggleConversationFollowUp(noteId, done),
    onSuccess: invalidatePerson,
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const removeNoteMutation = useMutation({
    mutationFn: deleteConversationNote,
    onSuccess: invalidatePerson,
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const removeMeetingMutation = useMutation({
    mutationFn: deleteMeeting,
    onSuccess: () => {
      invalidatePerson()
      queryClient.invalidateQueries({ queryKey: ['meetings'] })
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const removeMemoryMutation = useMutation({
    mutationFn: deleteMemory,
    onSuccess: () => {
      invalidatePerson()
      queryClient.invalidateQueries({ queryKey: ['memories'] })
      toast.success('Memory deleted.')
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  if (detailsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-56 rounded-3xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    )
  }

  if (detailsQuery.isError || !detailsQuery.data) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link to="/people">
            <ArrowLeft className="h-4 w-4" />
            Back to People
          </Link>
        </Button>
        <QueryErrorState
          error={detailsQuery.error ?? new Error('Person not found.')}
          onRetry={() => detailsQuery.refetch()}
        />
      </div>
    )
  }

  const {
    person,
    photos,
    links,
    meetings,
    conversationNotes,
    preferences,
    importantDates,
    memories,
  } = detailsQuery.data

  const meetingMarkers = meetings
    .filter((m) => m.latitude !== null && m.longitude !== null)
    .map((m) => ({
      id: m.id,
      title: m.location_name,
      subtitle: m.event_name || person.full_name,
      dateLabel: format(new Date(`${m.met_at}T00:00:00`), 'MMM d, yyyy'),
      latitude: m.latitude as number,
      longitude: m.longitude as number,
    }))

  const linkIcon = (platform: string) => {
    if (platform === 'instagram') {
      return (
        <svg className="h-4 w-4 text-[#B83268] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      )
    }
    if (platform === 'linkedin') {
      return (
        <svg className="h-4 w-4 text-[#0A66C2] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect width="4" height="12" x="2" y="9" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      )
    }
    if (platform === 'custom') return <Link2 className="h-4 w-4 text-forest-800 shrink-0" />
    return <Globe className="h-4 w-4 text-forest-800 shrink-0" />
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Breadcrumb + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/people">
            <ArrowLeft className="h-4 w-4" />
            Back to People
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => toggleFavoriteMutation.mutate()}
            disabled={toggleFavoriteMutation.isPending}
          >
            <Heart
              className={cn(
                'h-4 w-4',
                person.is_favorite ? 'fill-[#D9483B] text-[#D9483B]' : 'text-ink-500',
              )}
            />
            {person.is_favorite ? 'Favorited' : 'Favorite'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => toggleArchiveMutation.mutate()}
            disabled={toggleArchiveMutation.isPending}
          >
            {person.is_archived ? (
              <>
                <ArchiveRestore className="h-4 w-4" />
                Restore
              </>
            ) : (
              <>
                <Archive className="h-4 w-4" />
                Archive
              </>
            )}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Edit3 className="h-4 w-4" />
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-[#9E2D23] hover:bg-[#FDF2F0]"
            onClick={() => setDeleteDialogOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {/* Identity Hero Card */}
      <Card className="overflow-hidden">
        <CardContent className="p-6 sm:p-8 flex flex-col md:flex-row gap-6 items-start">
          <div className="relative shrink-0">
            <SignedImage
              path={person.main_photo_path}
              alt={person.full_name}
              fallbackName={person.full_name}
              className="h-32 w-32 sm:h-40 sm:w-40 rounded-3xl border border-cream-200 shadow-sm"
              fallbackClassName="text-4xl"
            />
            <button
              type="button"
              onClick={() => setPhotoModalOpen(true)}
              className="absolute -bottom-2 -right-2 rounded-full bg-forest-900 text-cream-50 p-2 shadow-md hover:bg-forest-800 transition-colors cursor-pointer"
              title="Add photo"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900">
                {person.full_name}
              </h1>
              {person.nickname && (
                <span className="text-base text-ink-500 font-medium">
                  &ldquo;{person.nickname}&rdquo;
                </span>
              )}
              {person.is_archived && <Badge variant="warm">Archived</Badge>}
            </div>

            {person.short_description && (
              <p className="text-sm sm:text-base text-ink-700 leading-relaxed max-w-2xl">
                {person.short_description}
              </p>
            )}

            {/* Tags & Physical Traits */}
            <div className="flex flex-wrap gap-2 pt-1">
              {person.tags.map((tag) => (
                <span
                  key={tag}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium',
                    getTagColorClass(tag),
                  )}
                >
                  {tag}
                </span>
              ))}
              {!profile?.privacy_hide_sensitive_traits &&
                person.physical_traits.map((trait) => (
                  <Badge key={trait} variant="outline" className="bg-cream-50">
                    <Sparkles className="h-3 w-3 text-forest-700" />
                    {trait}
                  </Badge>
                ))}
            </div>

            {/* Quick metadata bar */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-ink-500">
              {person.last_met_location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-forest-700" />
                  Last seen at <strong className="text-ink-900">{person.last_met_location}</strong>
                </span>
              )}
              {person.last_met_at && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-forest-700" />
                  {format(new Date(`${person.last_met_at}T00:00:00`), 'MMM d, yyyy')}
                </span>
              )}
            </div>
          </div>

          {/* Quick Add Action Stack */}
          <div className="flex flex-row md:flex-col flex-wrap gap-2 w-full md:w-44 shrink-0">
            <Button size="sm" onClick={() => setNoteModalOpen(true)} className="justify-start">
              <MessageSquareQuote className="h-4 w-4" />
              Add conversation
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setMeetingModalOpen(true)}
              className="justify-start"
            >
              <MapPin className="h-4 w-4" />
              Log meeting
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditingMemory(null)
                setMemoryModalOpen(true)
              }}
              className="justify-start"
            >
              <Sparkles className="h-4 w-4" />
              Add memory
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="conversations">
            Conversations ({conversationNotes.length})
          </TabsTrigger>
          <TabsTrigger value="meetings">Meetings ({meetings.length})</TabsTrigger>
          <TabsTrigger value="memories">Memories ({memories.length})</TabsTrigger>
          <TabsTrigger value="photos">Photos ({photos.length})</TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6">
          {/* Contact Details Card */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-lg">Contact details</CardTitle>
              <Button size="sm" variant="ghost" onClick={() => setEditOpen(true)}>
                <Edit3 className="h-3.5 w-3.5" />
                Edit contact info
              </Button>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl bg-cream-50 border border-cream-200 p-3.5 flex items-start gap-3">
                <div className="h-8 w-8 rounded-lg bg-forest-100 text-forest-900 flex items-center justify-center shrink-0">
                  <Phone className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                    Mobile{person.phone_country_name ? ` • ${person.phone_country_name}` : ''}
                  </p>
                  {person.mobile_number ? (
                    <a
                      href={`tel:${(person.phone_country_code || '') + person.mobile_number.replace(/\s+/g, '')}`}
                      className="text-sm font-medium text-ink-900 hover:text-forest-900 hover:underline mt-0.5 block truncate"
                    >
                      {formatPhoneNumber(person.phone_country_code, person.mobile_number)}
                    </a>
                  ) : (
                    <p className="text-xs text-ink-400 mt-0.5">Not added</p>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-cream-50 border border-cream-200 p-3.5 flex items-start gap-3">
                <div className="h-8 w-8 rounded-lg bg-[#E7F0FA] text-[#28537E] flex items-center justify-center shrink-0">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                    Email ID
                  </p>
                  {person.email ? (
                    <a
                      href={`mailto:${person.email}`}
                      className="text-sm font-medium text-ink-900 hover:text-forest-900 hover:underline mt-0.5 block truncate"
                    >
                      {person.email}
                    </a>
                  ) : (
                    <p className="text-xs text-ink-400 mt-0.5">Not added</p>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-cream-50 border border-cream-200 p-3.5 flex items-start gap-3">
                <div className="h-8 w-8 rounded-lg bg-[#F9EEDB] text-[#7D5518] flex items-center justify-center shrink-0">
                  <Home className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                    Home address{person.country ? ` • ${person.country}` : ''}
                  </p>
                  {person.home_address || person.country ? (
                    <p className="text-sm font-medium text-ink-900 mt-0.5 whitespace-pre-wrap break-words">
                      {[person.home_address, person.country].filter(Boolean).join(', ')}
                    </p>
                  ) : (
                    <p className="text-xs text-ink-400 mt-0.5">Not added</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Personal Preferences */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-lg">Preferences</CardTitle>
              <Button size="sm" variant="ghost" onClick={() => setPrefModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {preferences.length === 0 ? (
                <p className="text-xs text-ink-400">
                  Save favorite food, colors, hobbies, or gift ideas.
                </p>
              ) : (
                preferences.map((pref) => (
                  <div
                    key={pref.id}
                    className="flex items-start justify-between gap-2 rounded-xl bg-cream-50 border border-cream-200 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                        {pref.label}
                      </p>
                      <p className="text-sm font-medium text-ink-900 mt-0.5">{pref.value}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePrefMutation.mutate(pref.id)}
                      className="text-ink-400 hover:text-[#9E2D23] p-1 cursor-pointer"
                      aria-label="Delete preference"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Important Dates */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-lg">Important dates</CardTitle>
              <Button size="sm" variant="ghost" onClick={() => setDateModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {importantDates.length === 0 ? (
                <p className="text-xs text-ink-400">
                  Add their birthday, first meeting date, or anniversaries.
                </p>
              ) : (
                importantDates.map((item) => {
                  const days = daysUntilNextOccurrence(item.date_value, item.recurring)
                  return (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2 rounded-xl bg-cream-50 border border-cream-200 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-ink-900">{item.label}</p>
                        <p className="text-xs text-ink-500 mt-0.5">
                          {format(new Date(`${item.date_value}T00:00:00`), 'MMM d, yyyy')}
                          {item.recurring && ` • in ${days} day${days === 1 ? '' : 's'}`}
                        </p>
                        {item.notes && <p className="text-xs text-ink-400 mt-1">{item.notes}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDateMutation.mutate(item.id)}
                        className="text-ink-400 hover:text-[#9E2D23] p-1 cursor-pointer"
                        aria-label="Delete important date"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>

          {/* Social Links */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-lg">Social &amp; links</CardTitle>
              <Button size="sm" variant="ghost" onClick={() => setLinkModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {links.length === 0 ? (
                <p className="text-xs text-ink-400">
                  Add Instagram, LinkedIn, personal websites, or portfolios.
                </p>
              ) : (
                links.map((link) => (
                  <div
                    key={link.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-cream-50 border border-cream-200 px-3.5 py-2.5"
                  >
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 min-w-0 flex-1 hover:text-forest-900"
                    >
                      {linkIcon(link.platform)}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink-900 truncate capitalize">
                          {link.label || link.platform}
                        </p>
                        <p className="text-[11px] text-ink-400 truncate">{link.url}</p>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-ink-400 shrink-0" />
                    </a>
                    <button
                      type="button"
                      onClick={() => removeLinkMutation.mutate(link.id)}
                      className="text-ink-400 hover:text-[#9E2D23] p-1 cursor-pointer"
                      aria-label="Delete link"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
          </div>
        </TabsContent>

        {/* CONVERSATIONS TAB */}
        <TabsContent value="conversations" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-ink-900">
              Conversation memories
            </h2>
            <Button size="sm" onClick={() => setNoteModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Add conversation
            </Button>
          </div>

          {conversationNotes.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-ink-500">
                No conversation notes yet. Capture topics, quotes, and follow-up reminders.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {conversationNotes.map((note) => (
                <Card key={note.id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-base text-ink-900">
                          {note.title || 'Conversation note'}
                        </h3>
                        <p className="text-xs text-ink-400">
                          Saved {format(new Date(note.created_at), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeNoteMutation.mutate(note.id)}
                        className="text-ink-400 hover:text-[#9E2D23] p-1 cursor-pointer"
                        aria-label="Delete conversation note"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="text-sm text-ink-700 leading-relaxed whitespace-pre-wrap">
                      {note.notes}
                    </p>

                    {note.memorable_quote && (
                      <div className="rounded-xl bg-cream-100 border border-cream-200 px-4 py-3 flex items-start gap-2.5">
                        <Quote className="h-4 w-4 text-forest-700 shrink-0 mt-0.5" />
                        <p className="font-serif italic text-sm text-ink-900">
                          &ldquo;{note.memorable_quote}&rdquo;
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {note.topics.map((topic) => (
                          <Badge key={topic} variant="default">
                            {topic}
                          </Badge>
                        ))}
                      </div>

                      {note.follow_up_at && (
                        <button
                          type="button"
                          onClick={() =>
                            toggleFollowUpMutation.mutate({
                              noteId: note.id,
                              done: !note.follow_up_done,
                            })
                          }
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                            note.follow_up_done
                              ? 'bg-forest-100 text-forest-900 line-through opacity-75'
                              : 'bg-[#F9EEDB] text-[#7D5518]',
                          )}
                        >
                          {note.follow_up_done ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <Circle className="h-3.5 w-3.5" />
                          )}
                          Follow up{' '}
                          {format(new Date(`${note.follow_up_at}T00:00:00`), 'MMM d, yyyy')}
                        </button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* MEETINGS TAB */}
        <TabsContent value="meetings" className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-ink-900">Meeting history</h2>
            <Button size="sm" onClick={() => setMeetingModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Log meeting
            </Button>
          </div>

          {meetingMarkers.length > 0 && (
            <Card className="p-2.5">
              <MemoryMap markers={meetingMarkers} heightClass="h-60" />
            </Card>
          )}

          {meetings.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-ink-500">
                No meetings logged yet. Save the cafe, conference, or park where you met.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {meetings.map((meeting) => (
                <Card key={meeting.id}>
                  <CardContent className="p-5 flex items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-ink-900">
                          <MapPin className="h-4 w-4 text-forest-700" />
                          {meeting.location_name}
                        </span>
                        {meeting.event_name && <Badge variant="warm">{meeting.event_name}</Badge>}
                      </div>
                      <p className="text-xs text-ink-500">
                        {format(new Date(`${meeting.met_at}T00:00:00`), 'MMMM d, yyyy')}
                        {meeting.location_address ? ` • ${meeting.location_address}` : ''}
                      </p>
                      {meeting.notes && (
                        <p className="text-sm text-ink-700 pt-1">{meeting.notes}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMeetingMutation.mutate(meeting.id)}
                      className="text-ink-400 hover:text-[#9E2D23] p-1 cursor-pointer shrink-0"
                      aria-label="Delete meeting"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* MEMORIES TAB */}
        <TabsContent value="memories" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-ink-900">Saved memories</h2>
            <Button
              size="sm"
              onClick={() => {
                setEditingMemory(null)
                setMemoryModalOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Add memory
            </Button>
          </div>

          {memories.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-ink-500">
                No memories added for {person.full_name} yet.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {memories.map((mem) => (
                <Card key={mem.id} className="overflow-hidden">
                  {mem.photo_path && (
                    <SignedImage
                      path={mem.photo_path}
                      alt={mem.title}
                      className="h-44 w-full"
                    />
                  )}
                  <CardContent className="p-5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-ink-900">
                          {mem.title}
                        </h3>
                        <p className="text-xs text-ink-500">
                          {format(new Date(`${mem.memory_date}T00:00:00`), 'MMM d, yyyy')}
                          {mem.location_name ? ` • ${mem.location_name}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMemory(mem)
                            setMemoryModalOpen(true)
                          }}
                          className="p-1.5 text-ink-400 hover:text-ink-900 cursor-pointer"
                          aria-label="Edit memory"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeMemoryMutation.mutate(mem.id)}
                          className="p-1.5 text-ink-400 hover:text-[#9E2D23] cursor-pointer"
                          aria-label="Delete memory"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {mem.description && (
                      <p className="text-sm text-ink-700 leading-relaxed">{mem.description}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* PHOTOS TAB */}
        <TabsContent value="photos" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-ink-900">Photo gallery</h2>
            <Button size="sm" onClick={() => setPhotoModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Upload photo
            </Button>
          </div>

          {photos.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center space-y-2">
                <ImageIcon className="h-8 w-8 text-ink-400 mx-auto" />
                <p className="text-sm text-ink-500">No additional photos uploaded yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {photos.map((photo) => (
                <Card key={photo.id} className="overflow-hidden">
                  <div className="relative aspect-[4/3] bg-cream-200">
                    <SignedImage
                      path={photo.storage_path}
                      alt={photo.caption || person.full_name}
                      className="h-full w-full"
                    />
                    {photo.is_primary && (
                      <span className="absolute top-2.5 left-2.5 rounded-full bg-forest-900 px-2.5 py-0.5 text-[11px] font-medium text-white">
                        Primary
                      </span>
                    )}
                  </div>
                  <CardContent className="p-3.5 flex items-center justify-between gap-2">
                    <p className="text-xs text-ink-600 truncate">
                      {photo.caption || 'Saved photo'}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                      {!photo.is_primary && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPrimaryMutation.mutate(photo)}
                          title="Make primary photo"
                        >
                          <Star className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[#9E2D23]"
                        onClick={() => deletePhotoMutation.mutate(photo)}
                        title="Delete photo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <PersonFormDialog open={editOpen} onOpenChange={setEditOpen} person={person} />
      <AddPhotoDialog open={photoModalOpen} onOpenChange={setPhotoModalOpen} personId={person.id} />
      <AddLinkDialog open={linkModalOpen} onOpenChange={setLinkModalOpen} personId={person.id} />
      <AddPreferenceDialog
        open={prefModalOpen}
        onOpenChange={setPrefModalOpen}
        personId={person.id}
      />
      <AddImportantDateDialog
        open={dateModalOpen}
        onOpenChange={setDateModalOpen}
        personId={person.id}
      />
      <AddConversationNoteDialog
        open={noteModalOpen}
        onOpenChange={setNoteModalOpen}
        personId={person.id}
      />
      <AddMeetingDialog
        open={meetingModalOpen}
        onOpenChange={setMeetingModalOpen}
        personId={person.id}
      />
      <MemoryFormDialog
        open={memoryModalOpen}
        onOpenChange={(open) => {
          setMemoryModalOpen(open)
          if (!open) setEditingMemory(null)
        }}
        defaultPersonId={person.id}
        memory={editingMemory}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {person.full_name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes all notes, meetings, preferences, dates, and memories for{' '}
              {person.full_name}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deletePersonMutation.mutate()}>
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
