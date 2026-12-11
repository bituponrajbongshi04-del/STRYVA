create table if not exists public.youtube_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  channel_id text not null,
  channel_title text not null default '',
  channel_handle text,
  channel_thumbnail_url text,
  granted_scopes text[] not null default '{}',
  encrypted_access_token text,
  encrypted_refresh_token text,
  access_token_expires_at timestamptz,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_synced_at timestamptz
);
create index if not exists youtube_connections_channel_id_idx on public.youtube_connections(channel_id);
alter table public.youtube_connections enable row level security;
revoke all on public.youtube_connections from anon;
grant select, insert, update, delete on public.youtube_connections to authenticated;
drop policy if exists "Users manage own YouTube connection" on public.youtube_connections;
create policy "Users manage own YouTube connection" on public.youtube_connections
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
