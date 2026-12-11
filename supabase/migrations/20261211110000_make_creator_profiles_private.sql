drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Users read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
revoke select on public.profiles from anon;
grant select on public.profiles to authenticated;
