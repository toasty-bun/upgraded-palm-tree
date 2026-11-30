-- Tideline 2.0, Milestone 2: emotional color tracking.
-- Run this once in the Supabase SQL editor, alongside supabase-setup.sql.
-- Safe to re-run.

-- One row per color the user has customized or added beyond the built-in
-- default palette (the defaults themselves live in src/lib/emotion.js, not
-- here, so a brand-new user needs no seed rows).
create table if not exists public.emotion_palette (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  color_key text not null,
  label text not null,
  hex text not null,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, color_key)
);

alter table public.emotion_palette enable row level security;

drop policy if exists "palette_select_own" on public.emotion_palette;
drop policy if exists "palette_insert_own" on public.emotion_palette;
drop policy if exists "palette_update_own" on public.emotion_palette;
drop policy if exists "palette_delete_own" on public.emotion_palette;

create policy "palette_select_own" on public.emotion_palette for select using (auth.uid() = user_id);
create policy "palette_insert_own" on public.emotion_palette for insert with check (auth.uid() = user_id);
create policy "palette_update_own" on public.emotion_palette for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "palette_delete_own" on public.emotion_palette for delete using (auth.uid() = user_id);

-- One row per color selected in a check-in. Several rows share a
-- checkin_group_id when more than one color was picked at once. hex/label
-- are snapshotted at write time so editing or archiving a palette color
-- later doesn't rewrite how past check-ins looked.
create table if not exists public.color_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_group_id uuid not null,
  local_date date not null,
  color_key text not null,
  hex_snapshot text not null,
  label_snapshot text not null,
  created_at timestamptz not null default now()
);

create index if not exists color_checkins_user_date_idx on public.color_checkins (user_id, local_date);
create index if not exists color_checkins_group_idx on public.color_checkins (checkin_group_id);

alter table public.color_checkins enable row level security;

drop policy if exists "checkins_select_own" on public.color_checkins;
drop policy if exists "checkins_insert_own" on public.color_checkins;
drop policy if exists "checkins_update_own" on public.color_checkins;
drop policy if exists "checkins_delete_own" on public.color_checkins;

create policy "checkins_select_own" on public.color_checkins for select using (auth.uid() = user_id);
create policy "checkins_insert_own" on public.color_checkins for insert with check (auth.uid() = user_id);
create policy "checkins_update_own" on public.color_checkins for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "checkins_delete_own" on public.color_checkins for delete using (auth.uid() = user_id);
