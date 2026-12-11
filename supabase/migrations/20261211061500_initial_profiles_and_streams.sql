create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username is null or username ~ '^[a-zA-Z0-9_]{3,24}$')
);
alter table public.profiles enable row level security;
grant select, insert, update, delete on public.profiles to authenticated;
create policy "Profiles are publicly readable" on public.profiles for select to anon, authenticated using (true);
create policy "Users create own profile" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "Users update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "Users delete own profile" on public.profiles for delete to authenticated using ((select auth.uid()) = id);

create table if not exists public.streams (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft','scheduled','live','ended')),
  visibility text not null default 'public' check (visibility in ('public','unlisted','private')),
  scheduled_for timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists streams_owner_created_idx on public.streams(owner_id, created_at desc);
create index if not exists streams_public_status_idx on public.streams(status, visibility, created_at desc);
alter table public.streams enable row level security;
grant select, insert, update, delete on public.streams to authenticated;
grant select on public.streams to anon;
create policy "Authenticated users read owned or public streams" on public.streams for select to authenticated using ((select auth.uid()) = owner_id or (visibility = 'public' and status in ('live','ended')));
create policy "Owners create their streams" on public.streams for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Owners update their streams" on public.streams for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Owners delete their streams" on public.streams for delete to authenticated using ((select auth.uid()) = owner_id);
create policy "Anonymous visitors view public live streams" on public.streams for select to anon using (visibility = 'public' and status in ('live','ended'));
