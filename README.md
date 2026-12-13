# COLOSSEUM

A quiet, private library for the words you want to keep — quotes, film dialogues, book passages, thoughts, in any language.

Built to do four things well: **capture → save → search → revisit.** No feeds, no profiles, no folders to maintain.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Supabase Postgres + Supabase Auth (email/password, RLS on every row)
- Lucide icons
- Vercel for hosting

Runtime dependencies: React, Supabase client, Lucide, Tailwind. Nothing else.

## Features

- Distraction-free editor preserving text exactly (Tamil, Hindi, English, emoji, mixed scripts, long paragraphs)
- Optional author, source and tags — never required
- Instant client-side search across content, author, source and tags, Unicode-aware
- All / Favorites / Recent (last 7 days) filters, and newest / oldest / recently updated sorting
- Favorites and All quotes sections, grid (masonry) and list layouts
- Edit, delete with confirmation, duplicate, copy, native share
- JSON export and import (backups keep original timestamps and favorite state)
- Light and dark themes, remembered per device
- Local draft protection for unsaved new quotes, discard confirmation, beforeunload guard
- Toast feedback, loading skeletons, tailored empty states
- Mobile-first layout, touch targets, safe-area support, installable web manifest
- Keyboard shortcuts: `⌘K` / `Ctrl K` to search, `N` for a new quote

## Quick start

```bash
npm install
cp .env.example .env.local
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

Without credentials the app shows a setup screen instead of failing.

### 1. Create the Supabase project

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql). It creates the `quotes` table, indexes, the `updated_at` trigger, and all four RLS policies.
3. In **Project Settings → API**, copy:
   - Project URL → `VITE_SUPABASE_URL`
   - `anon` / public key (or the newer publishable key) → `VITE_SUPABASE_ANON_KEY`

Only the public/anon key belongs in the browser build. **Never** put the `service_role` key in any `VITE_` variable.

### 2. Create the owner account

Open the app, choose **First time? Create the owner account**, and sign up. If email confirmation is enabled you will need to confirm before signing in. Afterwards, disable new sign-ups:

**Supabase → Authentication → Sign In / Providers → Email → disable "Allow new users to sign up"** (or keep it if you want a closed personal sign-up page).

Under **Authentication → URL Configuration**, set the Site URL to your Vercel domain (and `http://localhost:5173` while developing).

### 3. Run

```bash
npm run dev      # local development
npm run build    # type-check + production build
npm run preview  # preview the production build
npm run lint     # oxlint
npm run smoke    # live Supabase check (sign-in, CRUD, favorites, RLS)
```

`npm run smoke` needs `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and a real account (`SMOKE_EMAIL`, `SMOKE_PASSWORD`) in `.env.local`. It creates one temporary quote, verifies Unicode round-trip, update, favorite toggling, delete, and that anonymous and cross-user access are blocked, then removes the quote.

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | local + Vercel | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | local + Vercel | Public anon/publishable key, protected by RLS |

`.env.local` is git-ignored. `.env.example` documents the required keys.

## Database

The full schema and policies live in [`supabase/schema.sql`](supabase/schema.sql).

`public.quotes`:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | primary key, `gen_random_uuid()` |
| `user_id` | `uuid` | owner, defaults to `auth.uid()`, cascades on user deletion |
| `content` | `text` | required, non-empty |
| `author` | `text` | optional |
| `source` | `text` | optional |
| `tags` | `text[]` | defaults to `{}` |
| `is_favorite` | `boolean` | defaults to `false` |
| `created_at` | `timestamptz` | defaults to `now()` |
| `updated_at` | `timestamptz` | maintained by trigger on update |

Security:

- RLS is enabled; select/insert/update/delete are each limited to rows where `user_id = auth.uid()`.
- `anon` has no table privileges; only `authenticated` can read or write.
- The client never sees another user's rows even if a request is crafted by hand.

## Deployment on Vercel

1. Push the repository to GitHub/GitLab.
2. In Vercel, **Add New → Project** and import the repo. Vite is detected automatically; the included `vercel.json` sets the build command and output directory.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Settings → Environment Variables** for Production (and Preview/Development if desired).
4. Deploy, then add the production URL to Supabase **Authentication → URL Configuration → Site URL / Redirect URLs**.
5. Sign in once on the deployed site and confirm the vault loads.

Because the Supabase anon key is public by design, security rests on RLS — keep the policies from the schema file intact.

### Alternative: Vercel CLI

```bash
npm i -g vercel
vercel
vercel env add VITE_SUPABASE_URL production
vercel env add VITE_SUPABASE_ANON_KEY production
vercel --prod
```

## Backups

**Export JSON** downloads `colosseum-YYYY-MM-DD.json`:

```json
{
  "app": "COLOSSEUM",
  "version": 1,
  "exported_at": "2026-01-01T00:00:00.000Z",
  "quotes": [
    {
      "content": "Text exactly as written",
      "author": "Optional",
      "source": "Optional",
      "tags": ["tag"],
      "is_favorite": false,
      "created_at": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

**Import JSON** also accepts a plain array of quote objects. Only entries with non-empty `content` are imported; original timestamps and favorite state are preserved when valid. Existing quotes are never overwritten or removed.

## Project structure

```
src/
  components/     Dashboard, QuoteCard, QuoteEditor, AuthScreen, dialogs, toasts
  contexts/       Supabase session provider
  hooks/          theme persistence
  lib/            Supabase client, quote queries, backup parsing, utilities
  index.css       design tokens, typography, shared primitives
supabase/
  schema.sql      table, indexes, trigger, RLS policies
```

## Performance notes

- All filtering and sorting happens in memory on the loaded collection; search makes no network requests.
- Quotes load in pages of 500 in the background and the dashboard renders 30 at a time with **Load more**.
- No UI component library, router, state manager or animation package.
- Production bundle is roughly 78 kB gzipped (React + Supabase + icons).
- Fonts are loaded with `display=swap`; system serif/sans fallbacks keep non-Latin scripts readable offline.

## PWA / mobile

A web manifest and icon are included, so Android Chrome offers "Add to Home screen" and the app opens standalone with the correct theme color. No service worker is registered on purpose: the app always fetches the latest build and Supabase data rather than serving stale cached HTML. This keeps the footprint and failure modes minimal.

## Design

Warm paper and ink in light mode, charcoal and parchment in dark mode, a single brass accent, Instrument Serif for the words themselves and Inter for the interface. Subtle borders, soft shadows, short transitions, and reduced-motion support.

---

COLOSSEUM · Your words stay yours.
