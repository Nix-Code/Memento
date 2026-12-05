import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Calendar, Loader2, MapPin, Plus } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { MemoryMap } from '@/components/MemoryMap'
import { PlaceAutocompleteInput } from '@/components/PlaceAutocompleteInput'
import { SignedImage } from '@/components/SignedImage'
import { QueryErrorState } from '@/components/QueryErrorState'
import { useAuth } from '@/contexts/AuthContext'
import { addMeeting, listMeetings, listPeopleLight } from '@/services/people'
import { formatErrorMessage } from '@/lib/utils'
import type { PlaceSelection } from '@/types/database'

export function PlacesPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [logOpen, setLogOpen] = useState(false)
  const [personId, setPersonId] = useState('')
  const [metAt, setMetAt] = useState(() => new Date().toISOString().slice(0, 10))
  const [locationName, setLocationName] = useState('')
  const [placeSelection, setPlaceSelection] = useState<PlaceSelection | null>(null)
  const [eventName, setEventName] = useState('')
  const [notes, setNotes] = useState('')

  const meetingsQuery = useQuery({
    queryKey: ['meetings', 1],
    queryFn: () => listMeetings(1, 50),
    enabled: Boolean(user),
  })

  const peopleQuery = useQuery({
    queryKey: ['people-light', user?.id],
    queryFn: listPeopleLight,
    enabled: logOpen && Boolean(user),
    staleTime: 1000 * 60 * 3,
  })

  const addMutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Not signed in.')
      if (!personId) throw new Error('Select a person.')
      if (!locationName.trim()) throw new Error('Location name is required.')
      return addMeeting({
        owner_id: user.id,
        person_id: personId,
        met_at: metAt,
        location_name: locationName,
        location_address: placeSelection?.location_address ?? null,
        google_place_id: placeSelection?.google_place_id ?? null,
        latitude: placeSelection?.latitude ?? null,
        longitude: placeSelection?.longitude ?? null,
        event_name: eventName,
        notes,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meetings'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      queryClient.invalidateQueries({ queryKey: ['people'] })
      toast.success('Meeting place saved.')
      setLocationName('')
      setPlaceSelection(null)
      setEventName('')
      setNotes('')
      setLogOpen(false)
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const meetings = meetingsQuery.data?.items ?? []
  const markers = meetings.map((m) => ({
    id: m.id,
    title: m.location_name,
    subtitle: m.people?.full_name ? `Met ${m.people.full_name}` : m.event_name,
    dateLabel: format(new Date(`${m.met_at}T00:00:00`), 'MMM d, yyyy'),
    latitude: m.latitude,
    longitude: m.longitude,
    onSelect: () => {
      if (m.person_id) navigate(`/people/${m.person_id}`)
    },
  }))

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900">Places</h1>
          <p className="text-sm text-ink-500 mt-1">
            Explore the cafes, parks, and venues where your connections happened.
          </p>
        </div>

        <Button onClick={() => setLogOpen(true)}>
          <Plus className="h-4 w-4" />
          Save meeting place
        </Button>
      </div>

      {meetingsQuery.isError && (
        <QueryErrorState error={meetingsQuery.error} onRetry={() => meetingsQuery.refetch()} />
      )}

      {/* Interactive Google Map */}
      <Card className="p-3">
        <MemoryMap
          markers={markers}
          heightClass="h-80 sm:h-96"
          emptyLabel="Select a Google Places venue when logging a meeting to pin it on your Memory Map."
        />
      </Card>

      {/* Saved Places List */}
      <div className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold text-ink-900">
          Previous meeting locations ({meetings.length})
        </h2>

        {meetingsQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32 rounded-2xl" />
            ))}
          </div>
        ) : meetings.length === 0 ? (
          <Card className="border-dashed border-2 border-cream-300 bg-white/80">
            <CardContent className="p-10 text-center space-y-2">
              <MapPin className="h-8 w-8 text-forest-800 mx-auto" />
              <p className="font-serif text-lg font-semibold text-ink-900">No saved places yet</p>
              <p className="text-sm text-ink-500">
                Log where you met someone to remember the venue, event, and date.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {meetings.map((meeting) => (
              <Card key={meeting.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5 flex items-start gap-4">
                  <Link to={`/people/${meeting.person_id}`} className="shrink-0">
                    <SignedImage
                      path={meeting.people?.main_photo_path}
                      alt={meeting.people?.full_name || 'Person'}
                      fallbackName={meeting.people?.full_name || 'M'}
                      className="h-12 w-12 rounded-2xl border border-cream-200"
                    />
                  </Link>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-base text-ink-900 truncate">
                        {meeting.location_name}
                      </h3>
                      {meeting.event_name && <Badge variant="warm">{meeting.event_name}</Badge>}
                    </div>
                    <p className="text-xs text-ink-500">
                      With{' '}
                      <Link
                        to={`/people/${meeting.person_id}`}
                        className="font-semibold text-forest-900 hover:underline"
                      >
                        {meeting.people?.full_name}
                      </Link>{' '}
                      &bull;{' '}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(`${meeting.met_at}T00:00:00`), 'MMM d, yyyy')}
                      </span>
                    </p>
                    {meeting.location_address && (
                      <p className="text-xs text-ink-400 truncate">{meeting.location_address}</p>
                    )}
                    {meeting.notes && (
                      <p className="text-xs text-ink-700 pt-1 line-clamp-2">{meeting.notes}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Log Meeting Place Modal */}
      <Dialog open={logOpen} onOpenChange={setLogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Save meeting location</DialogTitle>
            <DialogDescription>
              Search Google Places for a venue and connect it to someone in your directory.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault()
              addMutation.mutate()
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Person *</Label>
                <Select value={personId} onValueChange={setPersonId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose person" />
                  </SelectTrigger>
                  <SelectContent>
                    {(peopleQuery.data ?? []).map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="places-date">Meeting date *</Label>
                <Input
                  id="places-date"
                  type="date"
                  value={metAt}
                  onChange={(e) => setMetAt(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="places-venue">Venue / Place *</Label>
              <PlaceAutocompleteInput
                id="places-venue"
                value={locationName}
                onTextChange={(val) => {
                  setLocationName(val)
                  if (placeSelection && val !== placeSelection.location_name) {
                    setPlaceSelection(null)
                  }
                }}
                onPlaceSelected={(place) => {
                  setPlaceSelection(place)
                  setLocationName(place.location_name)
                }}
              />
              {placeSelection?.location_address && (
                <p className="text-[11px] text-forest-800">{placeSelection.location_address}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="places-event">Event name (optional)</Label>
              <Input
                id="places-event"
                placeholder="Coffee Catch-up, Design Meetup..."
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="places-notes">Meeting notes (optional)</Label>
              <Textarea
                id="places-notes"
                placeholder="Notes about this meeting..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={addMutation.isPending}>
                {addMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Save place
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
