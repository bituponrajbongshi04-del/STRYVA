create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username))
  where username is not null;
