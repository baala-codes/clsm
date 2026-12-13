-- COLOSSEUM — Supabase schema
-- Run this once in Supabase → SQL Editor.
-- Every row is owned by the authenticated user and protected by RLS.

create extension if not exists "pgcrypto";

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  content text not null check (length(btrim(content)) > 0),
  author text,
  source text,
  tags text[] not null default '{}'::text[],
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.quotes is 'Private quote collection, one owner per row.';

-- Fast reads for the dashboard and its favorites filter.
create index if not exists quotes_owner_created_idx on public.quotes (user_id, created_at desc);
create index if not exists quotes_owner_favorite_idx on public.quotes (user_id) where is_favorite;

-- Keep updated_at accurate without trusting the client.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists quotes_touch_updated_at on public.quotes;
create trigger quotes_touch_updated_at
  before update on public.quotes
  for each row
  execute function public.touch_updated_at();

-- Row Level Security: a user can only ever see and change their own rows.
alter table public.quotes enable row level security;

drop policy if exists "quotes_select_own" on public.quotes;
create policy "quotes_select_own"
  on public.quotes
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "quotes_insert_own" on public.quotes;
create policy "quotes_insert_own"
  on public.quotes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "quotes_update_own" on public.quotes;
create policy "quotes_update_own"
  on public.quotes
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "quotes_delete_own" on public.quotes;
create policy "quotes_delete_own"
  on public.quotes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Only signed-in users need table access; the anon key alone cannot read quotes.
revoke all on public.quotes from anon;
grant select, insert, update, delete on public.quotes to authenticated;
