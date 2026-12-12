-- YouTube OAuth ciphertext and metadata are accessed only by authenticated server handlers.
-- Browser clients no longer need direct table privileges.
drop policy if exists "Users manage own YouTube connection" on public.youtube_connections;
revoke all on public.youtube_connections from anon, authenticated;
grant select, insert, update, delete on public.youtube_connections to service_role;