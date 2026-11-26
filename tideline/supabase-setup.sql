-- Tideline: one row per user holding the whole app state.
-- Safe to re-run; if you already ran this for the Netlify version, you don't need to.
create table if not exists public.states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb
);

alter table public.states enable row level security;

drop policy if exists "states_select_own" on public.states;
drop policy if exists "states_insert_own" on public.states;
drop policy if exists "states_update_own" on public.states;
drop policy if exists "states_delete_own" on public.states;

create policy "states_select_own" on public.states for select using (auth.uid() = user_id);
create policy "states_insert_own" on public.states for insert with check (auth.uid() = user_id);
create policy "states_update_own" on public.states for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "states_delete_own" on public.states for delete using (auth.uid() = user_id);
