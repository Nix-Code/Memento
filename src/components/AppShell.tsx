import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Bell,
  Calendar,
  ChevronDown,
  Home,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { BrandLogo } from '@/components/BrandLogo'
import { SignedImage } from '@/components/SignedImage'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { PersonFormDialog } from '@/components/PersonFormDialog'
import { useAuth } from '@/contexts/AuthContext'
import { signOut } from '@/services/auth'
import { fetchDashboardSummary } from '@/services/dashboard'
import { searchMemento } from '@/services/search'
import { cn, formatErrorMessage, getInitials } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: Home },
  { to: '/people', label: 'People', icon: Users },
  { to: '/places', label: 'Places', icon: MapPin },
  { to: '/memories', label: 'Memories', icon: Sparkles },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function SidebarNav({
  displayName,
  email,
  avatarPath,
  onNavigate,
  onSettings,
  onSignOut,
}: {
  displayName: string
  email?: string
  avatarPath?: string | null
  onNavigate?: () => void
  onSettings: () => void
  onSignOut: () => void
}) {
  return (
    <div className="flex h-full flex-col justify-between bg-forest-900 text-cream-100 p-4 relative overflow-hidden">
      <svg
        viewBox="0 0 180 220"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-6 -left-6 w-44 h-52 text-forest-800/45"
      >
        <path
          d="M35 215C42 155 68 100 120 45"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M65 140C35 128 24 98 44 78C68 92 78 118 65 140Z" fill="currentColor" />
        <path d="M88 105C116 95 142 108 138 134C112 138 92 126 88 105Z" fill="currentColor" />
        <path d="M110 68C86 58 76 36 94 20C114 30 122 52 110 68Z" fill="currentColor" />
      </svg>

      <div className="relative z-10">
        <div className="flex items-center justify-between px-2 py-2 mb-6">
          <Link to="/dashboard" onClick={onNavigate}>
            <BrandLogo theme="light" size="md" />
          </Link>
          {onNavigate && (
            <button
              type="button"
              onClick={onNavigate}
              className="lg:hidden rounded-lg p-1.5 text-cream-200 hover:bg-forest-800 cursor-pointer"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav className="space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                    isActive
                      ? 'bg-forest-700/85 text-white shadow-2xs'
                      : 'text-cream-200/80 hover:bg-forest-800/75 hover:text-white',
                  )
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </div>

      <div className="relative z-10 pt-4 border-t border-forest-800/80">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-forest-800/75 transition-colors cursor-pointer"
            >
              <SignedImage
                path={avatarPath}
                alt={displayName}
                fallbackName={displayName}
                className="h-9 w-9 rounded-full shrink-0 border border-forest-600/60"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white truncate">{displayName}</p>
                <p className="text-[11px] text-forest-200/75 truncate">{email}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-forest-200/70 shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-52">
            <DropdownMenuItem onClick={onSettings}>
              <Settings className="h-4 w-4 text-ink-500" />
              Settings &amp; Privacy
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onSignOut} className="text-[#9E2D23]">
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [addPersonOpen, setAddPersonOpen] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Friend'

  const { data: summary } = useQuery({
    queryKey: ['dashboard-summary', user?.id],
    queryFn: fetchDashboardSummary,
    enabled: Boolean(user),
    staleTime: 1000 * 60 * 2,
  })

  const trimmedQuery = searchText.trim()
  const { data: quickResults, isFetching: isSearching } = useQuery({
    queryKey: ['quick-search', trimmedQuery],
    queryFn: () => searchMemento({ query: trimmedQuery, limit: 6 }),
    enabled: trimmedQuery.length >= 2 && searchFocused,
    staleTime: 1000 * 30,
  })

  const notificationCount =
    (summary?.allUpcomingDates.filter((d) => d.daysUntil <= 14).length ?? 0) +
    (summary?.pendingFollowUps.length ?? 0)

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault()
    if (!trimmedQuery) return
    setSearchFocused(false)
    navigate(`/search?q=${encodeURIComponent(trimmedQuery)}`)
  }

  async function handleSignOut() {
    try {
      await signOut()
      toast.success('Signed out.')
      navigate('/login', { replace: true })
    } catch (err) {
      toast.error(formatErrorMessage(err, 'Unable to sign out.'))
    }
  }

  return (
    <div className="min-h-screen bg-cream-100 text-ink-900 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarNav
          displayName={displayName}
          email={user?.email}
          avatarPath={profile?.avatar_path}
          onSettings={() => navigate('/settings')}
          onSignOut={handleSignOut}
        />
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-forest-950/45 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[82vw] h-full shadow-2xl">
            <SidebarNav
              displayName={displayName}
              email={user?.email}
              avatarPath={profile?.avatar_path}
              onNavigate={() => setMobileMenuOpen(false)}
              onSettings={() => {
                setMobileMenuOpen(false)
                navigate('/settings')
              }}
              onSignOut={handleSignOut}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-cream-300/70 bg-cream-100/90 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            {/* Mobile menu trigger */}
            <div className="flex items-center gap-2 lg:hidden">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <Link to="/dashboard">
                <BrandLogo theme="dark" size="sm" showText={false} />
              </Link>
            </div>

            {/* Global Search Bar */}
            <div className="relative flex-1 max-w-xl">
              <form onSubmit={handleSearchSubmit}>
                <Search className="h-4 w-4 text-ink-400 absolute left-3.5 top-3 pointer-events-none" />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => {
                    // Delay slightly so clicks on dropdown links register
                    setTimeout(() => setSearchFocused(false), 180)
                  }}
                  placeholder="Search people, places, memories, preferences..."
                  className="h-10 w-full rounded-full border border-cream-300 bg-white pl-10 pr-4 text-sm text-ink-900 placeholder:text-ink-400 shadow-2xs focus:outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/15"
                />
              </form>

              {/* Quick Live PostgreSQL Search Popover */}
              {searchFocused && trimmedQuery.length >= 2 && (
                <div className="absolute left-0 right-0 top-12 z-50 rounded-2xl border border-cream-300 bg-white p-2 shadow-xl">
                  <div className="flex items-center justify-between px-3 py-1.5 text-[11px] font-medium text-ink-400">
                    <span>{isSearching ? 'Searching your memories...' : 'Matching people'}</span>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        navigate(`/search?q=${encodeURIComponent(trimmedQuery)}`)
                      }}
                      className="text-forest-800 hover:underline cursor-pointer"
                    >
                      Full results &rarr;
                    </button>
                  </div>
                  {quickResults && quickResults.length > 0 ? (
                    <div className="space-y-1 max-h-72 overflow-y-auto">
                      {quickResults.map((res) => (
                        <button
                          key={res.person_id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault()
                            setSearchFocused(false)
                            navigate(`/people/${res.person_id}`)
                          }}
                          className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-cream-100 transition-colors cursor-pointer"
                        >
                          <SignedImage
                            path={res.main_photo_path}
                            alt={res.full_name}
                            fallbackName={res.full_name}
                            className="h-9 w-9 rounded-full shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-ink-900 truncate">
                              {res.full_name}
                            </p>
                            <p className="text-xs text-ink-500 truncate">
                              {res.matched_fields?.length
                                ? `Matched in ${res.matched_fields.join(', ')}`
                                : res.short_description || 'View profile'}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    !isSearching && (
                      <p className="px-3 py-4 text-xs text-ink-500 text-center">
                        No matches found yet. Press Enter to view search page.
                      </p>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Right Top Bar Actions */}
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => setAddPersonOpen(true)}
                className="hidden sm:inline-flex"
              >
                <Plus className="h-4 w-4" />
                Add person
              </Button>

              {/* Notifications Dropdown */}
              <DropdownMenu open={notificationsOpen} onOpenChange={setNotificationsOpen}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="relative rounded-full"
                    aria-label="Notifications"
                  >
                    <Bell className="h-4 w-4 text-ink-700" />
                    {notificationCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#D9483B] ring-2 ring-cream-100" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 p-2">
                  <div className="px-2.5 py-1.5 flex items-center justify-between">
                    <span className="font-serif text-sm font-semibold text-ink-900">
                      Reminders &amp; Dates
                    </span>
                    <Link
                      to="/calendar"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs font-medium text-forest-800 hover:underline"
                    >
                      Open calendar
                    </Link>
                  </div>
                  <DropdownMenuSeparator />
                  {notificationCount === 0 ? (
                    <p className="px-3 py-5 text-xs text-ink-500 text-center">
                      No upcoming dates or follow-ups in the next 14 days.
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto space-y-1">
                      {summary?.allUpcomingDates
                        .filter((d) => d.daysUntil <= 14)
                        .map((item) => (
                          <DropdownMenuItem
                            key={item.id}
                            onClick={() => navigate(`/people/${item.person_id}`)}
                            className="flex-col items-start gap-0.5 py-2"
                          >
                            <span className="text-xs font-semibold text-ink-900">
                              {item.people?.full_name} &bull; {item.label}
                            </span>
                            <span className="text-[11px] text-ink-500">
                              {item.daysUntil === 0
                                ? 'Today'
                                : `In ${item.daysUntil} day${item.daysUntil === 1 ? '' : 's'}`}
                            </span>
                          </DropdownMenuItem>
                        ))}
                      {summary?.pendingFollowUps.map((fu) => (
                        <DropdownMenuItem
                          key={fu.id}
                          onClick={() => navigate(`/people/${fu.person_id}`)}
                          className="flex-col items-start gap-0.5 py-2"
                        >
                          <span className="text-xs font-semibold text-ink-900">
                            Follow up with {fu.people?.full_name}
                          </span>
                          <span className="text-[11px] text-ink-500 line-clamp-1">
                            {fu.follow_up_at
                              ? format(new Date(`${fu.follow_up_at}T00:00:00`), 'MMM d, yyyy')
                              : 'Scheduled'}{' '}
                            &mdash; {fu.title || fu.notes}
                          </span>
                        </DropdownMenuItem>
                      ))}
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Top Right Avatar Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-1.5 rounded-full border border-cream-300 bg-white p-1 pr-2.5 hover:bg-cream-50 transition-colors cursor-pointer"
                    aria-label="Account menu"
                  >
                    {profile?.avatar_path ? (
                      <SignedImage
                        path={profile.avatar_path}
                        alt={displayName}
                        fallbackName={displayName}
                        className="h-7 w-7 rounded-full"
                      />
                    ) : (
                      <div className="h-7 w-7 rounded-full bg-forest-900 text-cream-50 flex items-center justify-center text-[11px] font-semibold">
                        {getInitials(displayName)}
                      </div>
                    )}
                    <ChevronDown className="h-3.5 w-3.5 text-ink-500" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <div className="px-2.5 py-2">
                    <p className="text-sm font-semibold text-ink-900 truncate">{displayName}</p>
                    <p className="text-xs text-ink-500 truncate">{user?.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/settings')}>
                    <Settings className="h-4 w-4 text-ink-500" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/search')}>
                    <Search className="h-4 w-4 text-ink-500" />
                    Smart Search
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="text-[#9E2D23]">
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Page Main Content */}
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>

      <PersonFormDialog open={addPersonOpen} onOpenChange={setAddPersonOpen} />
    </div>
  )
}
