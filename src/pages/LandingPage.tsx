import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarHeart,
  EyeOff,
  Heart,
  Lock,
  MapPin,
  MessageSquareQuote,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Clock,
  Coffee,
  CheckCircle2,
} from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'

const FEATURES = [
  {
    icon: Users,
    title: 'Visual people directory',
    description:
      'Keep photos, nicknames, tags, and subtle reminders like glasses or curly hair so you always recognize the people you meet.',
    accent: 'bg-forest-100 text-forest-900',
  },
  {
    icon: MessageSquareQuote,
    title: 'Conversation memory',
    description:
      'Capture topics you discussed, memorable quotes, and gentle follow-up reminders before the details fade.',
    accent: 'bg-[#ECE8FA] text-[#533D8B]',
  },
  {
    icon: MapPin,
    title: 'Meeting history',
    description:
      'Log the exact cafe, conference, or park where you met with Google Maps places, dates, and event notes.',
    accent: 'bg-[#E7F0FA] text-[#28537E]',
  },
  {
    icon: Heart,
    title: 'Personal preferences',
    description:
      'Remember their favorite coffee order, Japanese ramen spot, favorite color, hobbies, and thoughtful gift ideas.',
    accent: 'bg-[#FAE6EC] text-[#7E2F4C]',
  },
  {
    icon: CalendarHeart,
    title: 'Important dates',
    description:
      'Never miss a birthday, anniversary, or the day you first met, with a calm upcoming calendar and reminder view.',
    accent: 'bg-[#F9EEDB] text-[#7D5518]',
  },
  {
    icon: Search,
    title: 'Smart memory search',
    description:
      'Ask naturally across your whole journal—"Who likes Japanese food?" or "curly hair glasses"—backed by PostgreSQL full-text search.',
    accent: 'bg-[#E6F4F1] text-[#1D5C53]',
  },
]

const PREVIEW_PEOPLE = [
  {
    name: 'Aarav Menon',
    trait: 'Glasses',
    metAt: 'Met at Design Meetup',
    ago: '2 weeks ago',
    tags: ['Tech', 'Photography'],
    bg: 'from-[#DCE8DF] to-[#BFD4C5]',
    initials: 'AM',
  },
  {
    name: 'Maya Rao',
    trait: null,
    metAt: 'Met at Cafe Blue',
    ago: '1 month ago',
    tags: ['Coffee', 'Music'],
    bg: 'from-[#EFE2D1] to-[#DEC7A9]',
    initials: 'MR',
  },
  {
    name: 'Daniel Kim',
    trait: null,
    metAt: 'Met at Hackathon',
    ago: '2 months ago',
    tags: ['Gaming', 'Coding'],
    bg: 'from-[#DFE6F2] to-[#C2D0E6]',
    initials: 'DK',
  },
  {
    name: 'Priya Nair',
    trait: null,
    metAt: 'Met at College Fest',
    ago: '3 months ago',
    tags: ['Dance', 'Travel'],
    bg: 'from-[#E9E1F4] to-[#D4C5EA]',
    initials: 'PN',
  },
]

export function LandingPage() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-cream-100 text-ink-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-cream-300/70 bg-cream-100/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <Link to="/" className="focus:outline-none">
            <BrandLogo theme="dark" size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-ink-700">
            <a href="#preview" className="hover:text-forest-900 transition-colors">
              Preview
            </a>
            <a href="#features" className="hover:text-forest-900 transition-colors">
              Features
            </a>
            <a href="#privacy" className="hover:text-forest-900 transition-colors">
              Privacy
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Button asChild>
                <Link to="/dashboard">
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" className="hidden sm:inline-flex">
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild>
                  <Link to="/signup">
                    Get started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-16 sm:pt-20 sm:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-forest-200/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-40 -left-24 h-80 w-80 rounded-full bg-[#F5E7CE]/55 blur-3xl"
        />

        <div className="relative mx-auto max-w-4xl px-4 sm:px-6 text-center animate-fade-in-up">
          <div className="inline-flex items-center gap-2 rounded-full border border-forest-200 bg-forest-50 px-3.5 py-1 text-xs font-medium text-forest-900 mb-6">
            <Sparkles className="h-3.5 w-3.5 text-forest-700" />
            Personal CRM &amp; Memory Directory
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl font-semibold tracking-tight text-ink-900 leading-[1.08]">
            Your people,{' '}
            <span className="relative inline-block text-forest-900">
              remembered.
              <svg
                viewBox="0 0 220 14"
                fill="none"
                className="absolute -bottom-1.5 left-0 w-full h-3 text-forest-500/45"
                preserveAspectRatio="none"
              >
                <path
                  d="M2 10C65 3 145 2 218 9"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-ink-500 leading-relaxed">
            Keep the little details that make every connection meaningful. Remember who you met,
            what you talked about, and the moments worth remembering.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Button asChild size="lg" className="w-full sm:w-auto px-7">
              <Link to={user ? '/dashboard' : '/signup'}>
                Get started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto px-7">
              <a href="#features">Explore features</a>
            </Button>
          </div>
        </div>
      </section>

      {/* Product Preview Section */}
      <section id="preview" className="pb-20 sm:pb-28 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-3xl border border-cream-300/90 bg-white p-2 sm:p-3 shadow-[0_24px_60px_-15px_rgba(27,56,41,0.14)]">
            <div className="overflow-hidden rounded-2xl border border-cream-200 bg-cream-100 grid grid-cols-1 lg:grid-cols-[220px_1fr]">
              {/* Mock Sidebar */}
              <aside className="hidden lg:flex flex-col justify-between bg-forest-900 text-cream-100 p-5 relative overflow-hidden">
                <div>
                  <BrandLogo theme="light" size="sm" className="mb-7" />
                  <div className="space-y-1.5 text-sm">
                    <div className="rounded-xl bg-forest-700/80 px-3 py-2 font-medium text-white flex items-center gap-2.5">
                      <Users className="h-4 w-4" />
                      Dashboard
                    </div>
                    {['People', 'Places', 'Memories', 'Calendar', 'Settings'].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl px-3 py-2 text-cream-200/80 flex items-center gap-2.5"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-forest-200/60" />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl bg-forest-800/70 p-3 border border-forest-700/60">
                  <p className="text-xs font-medium text-white">Private Journal</p>
                  <p className="text-[11px] text-forest-200/80 mt-0.5">
                    Protected by Row Level Security
                  </p>
                </div>
              </aside>

              {/* Mock Main Content */}
              <div className="p-4 sm:p-6 space-y-5">
                {/* Mock Search Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 rounded-full border border-cream-300 bg-white px-4 py-2 text-xs sm:text-sm text-ink-400 flex-1 max-w-md shadow-2xs">
                    <Search className="h-4 w-4 text-ink-400 shrink-0" />
                    <span className="truncate">
                      Try &ldquo;Who did I meet at the coffee shop?&rdquo;
                    </span>
                  </div>
                  <div className="rounded-xl bg-forest-900 px-3.5 py-2 text-xs font-medium text-cream-50">
                    + Add person
                  </div>
                </div>

                {/* Mock Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-cream-300/80 bg-white p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-forest-100 text-forest-900 flex items-center justify-center">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xl font-bold text-ink-900 leading-none">128</p>
                      <p className="text-xs text-ink-500 mt-1">People saved</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-cream-300/80 bg-white p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[#F9EEDB] text-[#7D5518] flex items-center justify-center">
                      <CalendarHeart className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xl font-bold text-ink-900 leading-none">12</p>
                      <p className="text-xs text-ink-500 mt-1">Upcoming birthdays</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-cream-300/80 bg-white p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[#ECE8FA] text-[#533D8B] flex items-center justify-center">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xl font-bold text-ink-900 leading-none">8</p>
                      <p className="text-xs text-ink-500 mt-1">Recent memories</p>
                    </div>
                  </div>
                </div>

                {/* Mock People + Map Grid */}
                <div className="grid grid-cols-1 xl:grid-cols-[1fr_250px] gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-serif text-base font-semibold text-ink-900">
                        Recently remembered
                      </h3>
                      <span className="text-xs font-medium text-forest-900">View all &rarr;</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      {PREVIEW_PEOPLE.map((person) => (
                        <div
                          key={person.name}
                          className="rounded-2xl border border-cream-300/80 bg-white overflow-hidden shadow-2xs"
                        >
                          <div
                            className={`relative h-28 bg-gradient-to-br ${person.bg} flex items-center justify-center`}
                          >
                            <span className="font-serif text-2xl font-semibold text-forest-950/75">
                              {person.initials}
                            </span>
                            {person.trait && (
                              <span className="absolute top-2 right-2 rounded-full bg-forest-950/75 px-2 py-0.5 text-[10px] font-medium text-white">
                                {person.trait}
                              </span>
                            )}
                          </div>
                          <div className="p-3">
                            <p className="font-semibold text-sm text-ink-900 truncate">
                              {person.name}
                            </p>
                            <p className="text-[11px] text-ink-500 flex items-center gap-1 mt-1 truncate">
                              <MapPin className="h-3 w-3 shrink-0 text-forest-700" />
                              {person.metAt}
                            </p>
                            <p className="text-[11px] text-ink-400 flex items-center gap-1 mt-0.5">
                              <Clock className="h-3 w-3 shrink-0" />
                              {person.ago}
                            </p>
                            <div className="flex flex-wrap gap-1 mt-2">
                              {person.tags.map((t) => (
                                <span
                                  key={t}
                                  className="rounded-full bg-forest-50 border border-forest-200/70 px-2 py-0.5 text-[10px] font-medium text-forest-900"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mock Memory Map */}
                  <div className="rounded-2xl border border-cream-300/80 bg-white p-3.5 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-serif font-semibold flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-forest-900" />
                        Memory map
                      </span>
                      <span className="text-[11px] text-forest-800 font-medium">View all</span>
                    </div>
                    <div className="relative h-36 rounded-xl bg-[#E9EFE5] overflow-hidden border border-cream-200">
                      <div className="absolute inset-0 opacity-45 bg-[radial-gradient(#9CB59F_1px,transparent_1px)] [background-size:12px_12px]" />
                      <div className="absolute top-4 right-5 rounded-full bg-white px-2.5 py-1 text-[10px] font-medium shadow-sm flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#C94A38]" />
                        Indiranagar
                      </div>
                      <div className="absolute top-14 left-4 rounded-full bg-white px-2.5 py-1 text-[10px] font-medium shadow-sm flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-forest-700" />
                        Cubbon Park
                      </div>
                      <div className="absolute bottom-4 right-4 rounded-full bg-white px-2.5 py-1 text-[10px] font-medium shadow-sm flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#3573B8]" />
                        Coffee House
                      </div>
                    </div>
                    <div className="mt-3 rounded-xl bg-forest-50 p-2.5 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-ink-900">
                          Priya Nair&apos;s Birthday
                        </p>
                        <p className="text-[11px] text-ink-500">Dec 18 &bull; 12 days left</p>
                      </div>
                      <Coffee className="h-4 w-4 text-forest-800" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white border-y border-cream-300/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-forest-700">
              Thoughtfully Designed
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-ink-900">
              Everything you need to be genuinely attentive
            </h2>
            <p className="mt-3 text-ink-500">
              Built like a calm personal journal on the outside, powered by a structured contact
              directory and real search underneath.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature) => {
              const Icon = feature.icon
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-cream-300/80 bg-cream-50/70 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${feature.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-serif text-xl font-semibold text-ink-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm text-ink-500 leading-relaxed">{feature.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Privacy Section */}
      <section id="privacy" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl rounded-3xl bg-forest-900 text-cream-50 p-8 sm:p-12 lg:p-14 shadow-xl relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -bottom-16 h-64 w-64 rounded-full bg-forest-700/40 blur-2xl"
          />
          <div className="relative grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-forest-800 px-3 py-1 text-xs font-medium text-forest-200 mb-4">
                <ShieldCheck className="h-3.5 w-3.5" />
                Private by Architecture
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight">
                Your memories belong solely to you.
              </h2>
              <p className="mt-4 text-cream-200/85 leading-relaxed">
                Memento is a private sanctuary, not a social network. Every record, note, and
                uploaded photo is strictly scoped to the authenticated account owner—no public
                profiles, no sharing feeds, and no facial recognition.
              </p>
            </div>

            <div className="space-y-3 rounded-2xl bg-forest-950/50 border border-forest-700/60 p-6">
              {[
                {
                  icon: Lock,
                  text: 'PostgreSQL Row Level Security isolates every row to your user ID',
                },
                {
                  icon: EyeOff,
                  text: 'Private Supabase Storage buckets serve photos only via signed URLs',
                },
                {
                  icon: CheckCircle2,
                  text: 'Export your complete personal archive as JSON anytime',
                },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.text} className="flex items-start gap-3">
                    <Icon className="h-5 w-5 text-forest-200 shrink-0 mt-0.5" />
                    <p className="text-sm text-cream-100/90">{item.text}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 text-center">
        <div className="mx-auto max-w-2xl">
          <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-ink-900">
            Make every connection memorable.
          </h2>
          <p className="mt-4 text-ink-500">
            Start building your personal memory directory in under a minute.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="px-8">
              <Link to={user ? '/dashboard' : '/signup'}>
                {user ? 'Go to Dashboard' : 'Create your free account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-cream-300/80 bg-cream-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo theme="dark" size="sm" />
            <span className="text-xs text-ink-400">
              &copy; {new Date().getFullYear()} Memento. Private Personal CRM.
            </span>
          </div>
          <nav className="flex flex-wrap items-center gap-6 text-sm text-ink-500">
            <Link to="/about" className="hover:text-forest-900 transition-colors">
              About
            </Link>
            <Link to="/privacy" className="hover:text-forest-900 transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-forest-900 transition-colors">
              Terms
            </Link>
            <Link to="/contact" className="hover:text-forest-900 transition-colors">
              Contact
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
