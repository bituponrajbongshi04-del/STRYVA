-- Private security telemetry and atomic rate limiting.
-- These tables are service-role-only; browser clients must never read or write them.
create table if not exists public.security_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  severity text not null check (severity in ('info','warning','critical')),
  event_type text not null check (length(event_type) between 1 and 100),
  actor_id uuid references auth.users(id) on delete set null,
  ip_hash text,
  user_agent text,
  request_path text,
  details jsonb not null default '{}'::jsonb
);
create index if not exists security_events_created_at_idx on public.security_events (created_at desc);
create index if not exists security_events_severity_created_at_idx on public.security_events (severity, created_at desc);
create index if not exists security_events_actor_created_at_idx on public.security_events (actor_id, created_at desc);

alter table public.security_events enable row level security;
revoke all on public.security_events from anon, authenticated;
grant select, insert on public.security_events to service_role;
grant usage, select on sequence public.security_events_id_seq to service_role;

create table if not exists public.security_rate_limits (
  bucket text not null,
  key_hash text not null,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (bucket, key_hash)
);
alter table public.security_rate_limits enable row level security;
revoke all on public.security_rate_limits from anon, authenticated;
grant select, insert, update, delete on public.security_rate_limits to service_role;

create or replace function public.security_consume_rate_limit(
  p_bucket text,
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_reset boolean;
begin
  if p_bucket is null or length(p_bucket) < 1 or length(p_bucket) > 80
     or p_key_hash is null or length(p_key_hash) <> 64
     or p_limit < 1 or p_limit > 10000
     or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'Invalid rate-limit parameters';
  end if;

  insert into public.security_rate_limits (bucket, key_hash, window_started_at, request_count, updated_at)
  values (p_bucket, p_key_hash, now(), 1, now())
  on conflict (bucket, key_hash) do update
    set request_count = case
          when public.security_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
            then 1
          else public.security_rate_limits.request_count + 1
        end,
        window_started_at = case
          when public.security_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
            then now()
          else public.security_rate_limits.window_started_at
        end,
        updated_at = now()
  returning request_count into v_count;

  return v_count <= p_limit;
end;
$$;
revoke all on function public.security_consume_rate_limit(text,text,integer,integer) from public, anon, authenticated;
grant execute on function public.security_consume_rate_limit(text,text,integer,integer) to service_role;

-- Keep the table bounded. A scheduled cleanup can delete old rows without affecting live windows.
