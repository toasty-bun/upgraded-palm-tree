-- Tideline 2.0, Milestone 3: journaling.
-- Run this once in the Supabase SQL editor, alongside supabase-setup.sql
-- and supabase-emotion-setup.sql. Safe to re-run.

-- color_checkin_group_id is a loose, optional reference to a check-in event
-- in color_checkins (see supabase-emotion-setup.sql) — not a hard foreign
-- key, since checkin_group_id there isn't itself a unique/primary column
-- (several rows share one group id for a multi-color check-in).
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  body text not null default '',
  color_checkin_group_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists journal_entries_user_date_idx on public.journal_entries (user_id, local_date);

alter table public.journal_entries enable row level security;

drop policy if exists "journal_select_own" on public.journal_entries;
drop policy if exists "journal_insert_own" on public.journal_entries;
drop policy if exists "journal_update_own" on public.journal_entries;
drop policy if exists "journal_delete_own" on public.journal_entries;

create policy "journal_select_own" on public.journal_entries for select using (auth.uid() = user_id);
create policy "journal_insert_own" on public.journal_entries for insert with check (auth.uid() = user_id);
create policy "journal_update_own" on public.journal_entries for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "journal_delete_own" on public.journal_entries for delete using (auth.uid() = user_id);
