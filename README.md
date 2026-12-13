# COLOSSEUM

A quiet, private library for the words you want to keep — quotes, film dialogues, book passages, thoughts, in any language.

Built to do four things well: **capture → save → search → revisit.** No feeds, no profiles, no folders to maintain.

## live at 
          clsm.vercel.app 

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

COLOSSEUM · Your words stay yours.
