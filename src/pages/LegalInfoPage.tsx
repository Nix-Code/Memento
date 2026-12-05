import { Link } from 'react-router-dom'
import { ArrowLeft, Mail, ShieldCheck, BookOpen, FileText } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export type InfoSection = 'about' | 'privacy' | 'terms' | 'contact'

const CONTENT: Record<
  InfoSection,
  {
    title: string
    subtitle: string
    icon: typeof BookOpen
    paragraphs: string[]
  }
> = {
  about: {
    title: 'About Memento',
    subtitle: 'A quiet, intentional home for the details that matter in your relationships.',
    icon: BookOpen,
    paragraphs: [
      'Memento was built for people who care deeply about remembering the small things—where you first met someone, what book they recommended, their favorite cuisine, or the story behind an inside joke.',
      'Unlike noisy social networks or sales-driven CRMs, Memento feels like a personal memory journal paired with fast, structured search.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Your personal memories are private and accessible only to you.',
    icon: ShieldCheck,
    paragraphs: [
      'Every person profile, photo, meeting record, conversation note, and preference is protected by PostgreSQL Row Level Security (RLS) tied directly to your authenticated user ID.',
      'Uploaded photos are stored in a private Supabase Storage bucket and accessed exclusively via time-limited signed URLs. Memento never makes profiles public, never uses facial recognition, and never infers sensitive attributes from photos.',
      'You can export your full dataset as JSON or permanently delete your account and all associated records at any time from Settings.',
    ],
  },
  terms: {
    title: 'Terms of Use',
    subtitle: 'Simple terms for using your personal directory responsibly.',
    icon: FileText,
    paragraphs: [
      'You retain full ownership of all notes, dates, locations, and photos you save inside Memento.',
      'Please use Memento respectfully for personal relationship memory and do not upload content you do not have the right to store.',
    ],
  },
  contact: {
    title: 'Contact',
    subtitle: 'Questions, feedback, or privacy inquiries.',
    icon: Mail,
    paragraphs: [
      'Have a suggestion for Memento or need help configuring your workspace?',
      'Reach out to your workspace administrator or open an issue in your project repository. For account data requests, you can also export or delete your data directly in Settings.',
    ],
  },
}

export function LegalInfoPage({ section }: { section: InfoSection }) {
  const info = CONTENT[section]
  const Icon = info.icon

  return (
    <div className="min-h-screen bg-cream-100 text-ink-900">
      <header className="border-b border-cream-300/70 bg-cream-100">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/">
            <BrandLogo theme="dark" size="md" />
          </Link>
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Back to home
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-14">
        <Card>
          <CardHeader>
            <div className="h-11 w-11 rounded-xl bg-forest-100 text-forest-900 flex items-center justify-center mb-3">
              <Icon className="h-5 w-5" />
            </div>
            <CardTitle className="text-3xl">{info.title}</CardTitle>
            <p className="text-sm text-ink-500 mt-1">{info.subtitle}</p>
          </CardHeader>
          <CardContent className="space-y-4 text-ink-700 leading-relaxed">
            {info.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
