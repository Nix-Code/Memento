import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  Cake,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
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
import { SignedImage } from '@/components/SignedImage'
import { QueryErrorState } from '@/components/QueryErrorState'
import { useAuth } from '@/contexts/AuthContext'
import { fetchDashboardSummary, listAllImportantDates } from '@/services/dashboard'
import { addImportantDate, deleteImportantDate, listPeopleLight } from '@/services/people'
import { cn, daysUntilNextOccurrence, formatErrorMessage, nextOccurrenceDate } from '@/lib/utils'

const DATE_TYPE_BADGE: Record<string, string> = {
  birthday: 'bg-[#F9EEDB] text-[#7D5518]',
  anniversary: 'bg-[#FAE6EC] text-[#7E2F4C]',
  first_meeting: 'bg-forest-100 text-forest-900',
  custom: 'bg-[#ECE8FA] text-[#533D8B]',
}

export function CalendarPage() {
  const { user, profile } = useAuth()
  const queryClient = useQueryClient()

  const [currentMonth, setCurrentMonth] = useState(() => new Date())
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [addOpen, setAddOpen] = useState(false)

  const [personId, setPersonId] = useState('')
  const [dateType, setDateType] = useState('birthday')
  const [label, setLabel] = useState('Birthday')
  const [dateValue, setDateValue] = useState('')
  const [recurring, setRecurring] = useState(true)
  const [remindDays, setRemindDays] = useState('7')
  const [notes, setNotes] = useState('')

  const datesQuery = useQuery({
    queryKey: ['important-dates', user?.id],
    queryFn: listAllImportantDates,
    enabled: Boolean(user),
  })

  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary', user?.id],
    queryFn: fetchDashboardSummary,
    enabled: Boolean(user),
  })

  const peopleQuery = useQuery({
    queryKey: ['people-light', user?.id],
    queryFn: listPeopleLight,
    enabled: addOpen && Boolean(user),
  })

  const addMutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Not signed in.')
      if (!personId || !dateValue) throw new Error('Person and date are required.')
      return addImportantDate({
        owner_id: user.id,
        person_id: personId,
        date_type: dateType,
        label: label || dateType,
        date_value: dateValue,
        recurring,
        remind_days_before: Number(remindDays) || 7,
        notes,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['important-dates'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      toast.success('Date added to calendar.')
      setDateValue('')
      setNotes('')
      setAddOpen(false)
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteImportantDate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['important-dates'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      toast.success('Date removed.')
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const filteredDates = useMemo(() => {
    const raw = datesQuery.data ?? []
    return raw.filter((d) => typeFilter === 'all' || d.date_type === typeFilter)
  }, [datesQuery.data, typeFilter])

  const upcomingReminders = useMemo(() => {
    return filteredDates
      .map((d) => ({
        ...d,
        daysUntil: daysUntilNextOccurrence(d.date_value, d.recurring),
        nextDate: nextOccurrenceDate(d.date_value, d.recurring),
      }))
      .filter((d) => d.daysUntil >= 0 && d.daysUntil <= 60)
      .sort((a, b) => a.daysUntil - b.daysUntil)
  }, [filteredDates])

  const birthdayDates = useMemo(() => {
    return (datesQuery.data ?? [])
      .filter((d) => d.date_type === 'birthday')
      .map((d) => ({
        ...d,
        daysUntil: daysUntilNextOccurrence(d.date_value, d.recurring),
        nextDate: nextOccurrenceDate(d.date_value, d.recurring),
      }))
      .sort((a, b) => a.daysUntil - b.daysUntil)
  }, [datesQuery.data])

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth))
    const end = endOfWeek(endOfMonth(currentMonth))
    return eachDayOfInterval({ start, end })
  }, [currentMonth])

  function eventsForDay(day: Date) {
    const m = day.getMonth() + 1
    const d = day.getDate()
    const y = day.getFullYear()
    return filteredDates.filter((item) => {
      const [iy, im, id] = item.date_value.split('-').map(Number)
      if (item.recurring) {
        return im === m && id === d
      }
      return iy === y && im === m && id === d
    })
  }

  function handleDownloadIcs() {
    if (filteredDates.length === 0) {
      toast.info('Add at least one important date to export an .ics calendar.')
      return
    }
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Memento//Personal CRM//EN',
      ...filteredDates.flatMap((item) => {
        const next = nextOccurrenceDate(item.date_value, item.recurring)
        const yyyymmdd = format(next, 'yyyyMMdd')
        const summary = `${item.people?.full_name ?? 'Friend'} - ${item.label}`.replace(
          /[,;]/g,
          ' ',
        )
        return [
          'BEGIN:VEVENT',
          `UID:${item.id}@memento.local`,
          `DTSTART;VALUE=DATE:${yyyymmdd}`,
          `SUMMARY:${summary}`,
          item.recurring ? 'RRULE:FREQ=YEARLY' : '',
          'END:VEVENT',
        ].filter(Boolean)
      }),
      'END:VCALENDAR',
    ]

    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'memento-dates.ics'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Downloaded memento-dates.ics')
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900">Calendar</h1>
          <p className="text-sm text-ink-500 mt-1">
            Birthdays, anniversaries, first meeting dates, and personal milestones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleDownloadIcs}>
            <Download className="h-4 w-4" />
            Export .ics
          </Button>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add date
          </Button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: 'All dates' },
          { key: 'birthday', label: 'Birthdays' },
          { key: 'anniversary', label: 'Anniversaries' },
          { key: 'first_meeting', label: 'First met' },
          { key: 'custom', label: 'Custom' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTypeFilter(item.key)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              typeFilter === item.key
                ? 'bg-forest-900 text-cream-50'
                : 'bg-white border border-cream-300 text-ink-700 hover:bg-cream-50',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {datesQuery.isError && (
        <QueryErrorState error={datesQuery.error} onRetry={() => datesQuery.refetch()} />
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-6 items-start">
        {/* Month Calendar Grid */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-xl">{format(currentMonth, 'MMMM yyyy')}</CardTitle>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentMonth(new Date())}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 text-center text-[11px] font-semibold uppercase tracking-wider text-ink-400 pb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day) => {
                const events = eventsForDay(day)
                const inMonth = isSameMonth(day, currentMonth)
                return (
                  <div
                    key={day.toISOString()}
                    className={cn(
                      'min-h-[78px] rounded-xl border p-1.5 text-left transition-colors',
                      inMonth ? 'border-cream-200 bg-white' : 'border-transparent bg-cream-100/50 opacity-50',
                      isToday(day) && 'ring-2 ring-forest-700/40 bg-forest-50/40',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-medium',
                        isToday(day) ? 'bg-forest-900 text-white' : 'text-ink-700',
                      )}
                    >
                      {format(day, 'd')}
                    </span>
                    <div className="mt-1 space-y-1">
                      {events.slice(0, 2).map((ev) => (
                        <Link
                          key={ev.id}
                          to={`/people/${ev.person_id}`}
                          className={cn(
                            'block truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium',
                            DATE_TYPE_BADGE[ev.date_type] ?? DATE_TYPE_BADGE.custom,
                          )}
                          title={`${ev.people?.full_name}: ${ev.label}`}
                        >
                          {ev.people?.full_name?.split(' ')[0]} &bull; {ev.label}
                        </Link>
                      ))}
                      {events.length > 2 && (
                        <span className="block text-[10px] text-ink-400 px-1">
                          +{events.length - 2} more
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Birthday Dates, Upcoming Reminders & Google Calendar Status */}
        <div className="space-y-5">
          {/* Dedicated Birthday Dates Section */}
          <Card className="border-[#EBDAB9] bg-[#FFFDF8]">
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Cake className="h-4.5 w-4.5 text-[#9A6316]" />
                Birthday dates ({birthdayDates.length})
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setDateType('birthday')
                  setLabel('Birthday')
                  setRecurring(true)
                  setAddOpen(true)
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add birthday
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {datesQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-14 rounded-xl" />
                  <Skeleton className="h-14 rounded-xl" />
                </div>
              ) : birthdayDates.length === 0 ? (
                <p className="text-xs text-ink-500">
                  No birthdays saved yet. Add a birthday here or inside any person&apos;s profile to
                  see them on your calendar.
                </p>
              ) : (
                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {birthdayDates.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#EFE2C6] bg-white p-3"
                    >
                      <Link
                        to={`/people/${item.person_id}`}
                        className="flex items-center gap-3 min-w-0 flex-1"
                      >
                        <SignedImage
                          path={item.people?.main_photo_path}
                          alt={item.people?.full_name || 'Person'}
                          fallbackName={item.people?.full_name || 'M'}
                          className="h-10 w-10 rounded-full shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink-900 truncate">
                            {item.people?.full_name}
                          </p>
                          <p className="text-xs text-ink-500 truncate">
                            Born {format(new Date(`${item.date_value}T00:00:00`), 'MMM d, yyyy')} &bull;
                            Next: {format(item.nextDate, 'MMM d')}
                          </p>
                        </div>
                      </Link>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge variant="warm">
                          {item.daysUntil === 0 ? 'Today' : `${item.daysUntil}d`}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(item.id)}
                          className="p-1 text-ink-400 hover:text-[#9E2D23] cursor-pointer"
                          aria-label="Delete birthday"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Bell className="h-4 w-4 text-forest-800" />
                Upcoming reminders (60 days)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {datesQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-14 rounded-xl" />
                  <Skeleton className="h-14 rounded-xl" />
                </div>
              ) : upcomingReminders.length === 0 ? (
                <p className="text-xs text-ink-500">
                  No important dates coming up in the next 60 days.
                </p>
              ) : (
                upcomingReminders.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-cream-200 bg-cream-50/70 p-3"
                  >
                    <Link
                      to={`/people/${item.person_id}`}
                      className="flex items-center gap-3 min-w-0 flex-1"
                    >
                      <SignedImage
                        path={item.people?.main_photo_path}
                        alt={item.people?.full_name || item.label}
                        fallbackName={item.people?.full_name || 'M'}
                        className="h-10 w-10 rounded-full shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink-900 truncate">
                          {item.people?.full_name}
                        </p>
                        <p className="text-xs text-ink-500 truncate">
                          {item.label} &bull; {format(item.nextDate, 'MMM d, yyyy')}
                        </p>
                      </div>
                    </Link>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge variant="warm">
                        {item.daysUntil === 0 ? 'Today' : `${item.daysUntil}d`}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(item.id)}
                        className="p-1 text-ink-400 hover:text-[#9E2D23] cursor-pointer"
                        aria-label="Delete date"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}

              {/* Conversation Follow-Up Reminders */}
              {(summaryQuery.data?.pendingFollowUps.length ?? 0) > 0 && (
                <div className="pt-3 border-t border-cream-200 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">
                    Conversation follow-ups
                  </p>
                  {summaryQuery.data!.pendingFollowUps.map((fu) => (
                    <Link
                      key={fu.id}
                      to={`/people/${fu.person_id}`}
                      className="block rounded-xl border border-cream-200 bg-white p-3 hover:bg-cream-50"
                    >
                      <p className="text-xs font-semibold text-forest-900">
                        {fu.people?.full_name}
                      </p>
                      <p className="text-xs text-ink-600 line-clamp-1 mt-0.5">
                        {fu.title || fu.notes}
                      </p>
                      {fu.follow_up_at && (
                        <p className="text-[11px] text-ink-400 mt-1">
                          Due {format(new Date(`${fu.follow_up_at}T00:00:00`), 'MMM d, yyyy')}
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Honest Google Calendar Preparation Card */}
          <Card className="border-cream-300 bg-cream-50/90">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-forest-800" />
                  Google Calendar sync
                </CardTitle>
                <Badge variant={profile?.google_calendar_connected ? 'default' : 'muted'}>
                  {profile?.google_calendar_connected ? 'OAuth Configured' : 'Phase 2'}
                </Badge>
              </div>
              <CardDescription className="text-xs leading-relaxed">
                Two-way Google Calendar OAuth synchronization is planned for the next phase.
                Synchronization is currently <strong>inactive</strong>; you can export your saved
                dates anytime as an <code className="bg-cream-200 px-1 rounded">.ics</code> file.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-2 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleDownloadIcs}>
                <Download className="h-3.5 w-3.5" />
                Download .ics file
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  toast.info(
                    'Google Calendar OAuth sync is not configured in this deployment. Use Export .ics to import dates into Google Calendar.',
                  )
                }
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Setup details
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Important Date Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add important date</DialogTitle>
            <DialogDescription>
              Track a birthday, anniversary, or milestone for someone in Memento.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault()
              addMutation.mutate()
            }}
            className="space-y-4"
          >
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select
                  value={dateType}
                  onValueChange={(val) => {
                    setDateType(val)
                    const defaults: Record<string, string> = {
                      birthday: 'Birthday',
                      anniversary: 'Anniversary',
                      first_meeting: 'First Met',
                      custom: '',
                    }
                    setLabel(defaults[val] ?? '')
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="birthday">Birthday</SelectItem>
                    <SelectItem value="anniversary">Anniversary</SelectItem>
                    <SelectItem value="first_meeting">First meeting date</SelectItem>
                    <SelectItem value="custom">Custom date</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cal-date">Date *</Label>
                <Input
                  id="cal-date"
                  type="date"
                  value={dateValue}
                  onChange={(e) => setDateValue(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="cal-label">Label *</Label>
                <Input
                  id="cal-label"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cal-remind">Remind days before</Label>
                <Input
                  id="cal-remind"
                  type="number"
                  min={0}
                  max={90}
                  value={remindDays}
                  onChange={(e) => setRemindDays(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-cream-200 bg-white px-3.5 py-2.5">
              <Label htmlFor="cal-recurring" className="normal-case text-sm font-medium text-ink-900">
                Repeats yearly
              </Label>
              <Switch id="cal-recurring" checked={recurring} onCheckedChange={setRecurring} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cal-notes">Notes (optional)</Label>
              <Input
                id="cal-notes"
                placeholder="Gift idea or celebration note..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={addMutation.isPending}>
                {addMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Save date
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
