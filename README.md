# Memento — Personal CRM & Memory Directory

Memento is a responsive web application that combines a personal memory journal with a structured contact directory. Keep track of the people you meet, their photos, where you met, conversations, personal preferences, and important dates—all secured behind Supabase Authentication and PostgreSQL Row Level Security.

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix UI primitives), React Router, TanStack Query, Lucide React
- **Backend:** Supabase (Authentication, PostgreSQL, Private Storage, Row Level Security)
- **Maps & Venues:** Google Maps Platform (Maps JavaScript API & Places Autocomplete)

---

## Project Structure

```text
├── .env.example
├── supabase/
│   └── migrations/
│       ├── 0001_initial_schema.sql      # Core tables, triggers, and RLS policies
│       ├── 0002_storage_and_search.sql  # Private storage bucket, FTS RPC, delete_my_account RPC
│       └── 0003_contact_details.sql     # Contact details (phone + country, home address, email)
└── src/
    ├── components/
    │   ├── ui/                          # Reusable shadcn/ui primitives
    │   ├── person/                      # Profile detail modals (photos, links, notes, meetings, dates)
    │   ├── AppShell.tsx                 # Forest green sidebar, mobile drawer, global search & header
    │   ├── MemoryMap.tsx                # Google Maps interactive pin viewer
    │   ├── PersonCard.tsx               # Grid & list cards for people
    │   ├── PersonFormDialog.tsx         # Add / edit person modal with private photo upload
    │   ├── MemoryFormDialog.tsx         # Add / edit memory modal with place autocomplete
    │   ├── PlaceAutocompleteInput.tsx   # Google Places venue search input
    │   ├── ProtectedRoute.tsx           # Session guard for dashboard routes
    │   └── SignedImage.tsx              # Signed-URL renderer for private Supabase Storage
    ├── contexts/
    │   └── AuthContext.tsx              # Persistent Supabase session & profile state
    ├── lib/
    │   ├── googleMaps.ts                # Google Maps & Places loader
    │   ├── supabase.ts                  # Supabase browser client
    │   └── utils.ts                     # Shared formatting & date utilities
    ├── pages/
    │   ├── auth/                        # Login, Signup, Forgot Password, Reset Password
    │   ├── LandingPage.tsx              # Public landing page
    │   ├── DashboardPage.tsx            # Overview, stats, recently added, memory map, next birthday
    │   ├── PeoplePage.tsx               # Directory with search, tag filters, sort, grid/list, pagination
    │   ├── PersonProfilePage.tsx        # Full person profile (identity, links, prefs, dates, notes, meetings, photos)
    │   ├── PlacesPage.tsx               # Saved meeting locations & Google Map
    │   ├── MemoriesPage.tsx             # Chronological memories timeline
    │   ├── CalendarPage.tsx             # Month calendar, upcoming reminders, .ics export
    │   ├── SearchPage.tsx               # PostgreSQL full-text search across all memory records
    │   └── SettingsPage.tsx             # Profile, password, privacy toggles, JSON export, account deletion
    ├── services/                        # Reusable Supabase API service functions
    └── types/                           # TypeScript database models
```

---

## Local Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase

1. Create a new project at [supabase.com](https://supabase.com).
2. Run the SQL migrations in order via the **Supabase SQL Editor** (or `supabase db push` if using Supabase CLI):
   - [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
   - [`supabase/migrations/0002_storage_and_search.sql`](supabase/migrations/0002_storage_and_search.sql)
   - [`supabase/migrations/0003_contact_details.sql`](supabase/migrations/0003_contact_details.sql)
3. In **Authentication → Providers**, enable:
   - **Email** (and optionally configure email confirmations)
   - **Google** (add your Google OAuth Client ID and Client Secret if using Google login)
4. In **Authentication → URL Configuration**, add your local and production redirect URLs:
   - `http://localhost:5173/dashboard`
   - `http://localhost:5173/reset-password`

### 3. Configure Google Maps Platform

1. Create or select a project in the [Google Cloud Console](https://console.cloud.google.com/).
2. Enable **Maps JavaScript API** and **Places API**.
3. Create a browser API key restricted by HTTP referrer (`http://localhost:5173/*` and your production domain) and API restrictions (Maps JavaScript API + Places API).

### 4. Set Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-or-anon-key
VITE_GOOGLE_MAPS_API_KEY=your-restricted-google-maps-browser-key
```

> Never place your Supabase `service_role` key in `.env` or client code.

### 5. Run Locally

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Security & Privacy Notes

- **Row Level Security (RLS):** Enabled on all 9 tables (`profiles`, `people`, `person_photos`, `person_links`, `meetings`, `conversation_notes`, `person_preferences`, `important_dates`, `memories`). Every query and mutation is scoped to `auth.uid() = owner_id`.
- **Private Storage:** The `memento-photos` bucket is private (`public = false`) and enforces folder-level policies requiring `<auth.uid()>/...` paths. Images are rendered using short-lived signed URLs.
- **No Facial Recognition:** Memento does not perform facial recognition or infer sensitive attributes from photos.
- **Google Calendar:** Two-way Google Calendar sync is intentionally marked inactive unless OAuth is configured; `.ics` export is available immediately on the Calendar page.

---

## Production Build & Deployment

### Build & Typecheck

```bash
npm run build
```

### Deploy (Vercel / Netlify / Cloudflare Pages)

1. Connect your repository to Vercel, Netlify, or Cloudflare Pages.
2. Set the build command to `npm run build` and output directory to `dist`.
3. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_GOOGLE_MAPS_API_KEY` in the hosting provider's environment variables.
4. Configure SPA fallback rewrites so all client routes (`/dashboard`, `/people/*`, etc.) serve `index.html`.
5. Add your production domain to Supabase **Authentication → URL Configuration** and Google Maps API key HTTP referrer restrictions.
