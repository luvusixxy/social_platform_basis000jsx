create extension if not exists pgcrypto;

create or replace function public.normalize_username(value text)
returns text
language sql
immutable
as $$
  select left(
    trim(
      both '_' from regexp_replace(
        regexp_replace(
          regexp_replace(lower(trim(coalesce(value, ''))), '[@\s-]+', '_', 'g'),
          '[^a-z0-9_]',
          '',
          'g'
        ),
        '_+',
        '_',
        'g'
      )
    ),
    24
  )
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null,
  bio text not null default '',
  theme_color text not null default '#f4f4f5',
  hero_title text not null default '',
  hero_subtitle text not null default '',
  favorite_things text not null default '',
  avatar_path text not null default '',
  avatar_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if exists (
    select 1
    from public.profiles
    where char_length(public.normalize_username(username)) < 3
  ) then
    raise exception 'Resolve existing usernames that become shorter than 3 characters after normalization before applying this migration.';
  end if;

  if exists (
    select 1
    from public.profiles
    group by public.normalize_username(username)
    having count(*) > 1
  ) then
    raise exception 'Resolve existing duplicate usernames after normalization before applying this migration.';
  end if;
end
$$;

update public.profiles
set username = public.normalize_username(username)
where username is distinct from public.normalize_username(username);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default '',
  body text not null default '',
  image_path text not null default '',
  image_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pins (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  text text not null default '',
  image_path text not null default '',
  image_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint follows_no_self_follow check (follower_id <> following_id)
);

create index if not exists follows_following_id_idx on public.follows (following_id);
create index if not exists follows_follower_id_idx on public.follows (follower_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.apply_profile_username_rules()
returns trigger
language plpgsql
as $$
begin
  new.username = public.normalize_username(new.username);

  if char_length(new.username) < 3 then
    raise exception 'A valid username with at least 3 characters is required.';
  end if;

  return new;
end;
$$;

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_username text;
  next_display_name text;
begin
  normalized_username := public.normalize_username(new.raw_user_meta_data ->> 'username');
  next_display_name := trim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));

  if char_length(normalized_username) < 3 then
    raise exception 'Choose a unique username with at least 3 characters.';
  end if;

  insert into public.profiles (
    id,
    username,
    display_name,
    bio,
    theme_color,
    hero_title,
    hero_subtitle,
    favorite_things,
    avatar_path,
    avatar_url
  )
  values (
    new.id,
    normalized_username,
    coalesce(nullif(next_display_name, ''), normalized_username),
    '',
    '#f4f4f5',
    'Welcome to LetterBox',
    'Part diary, part mood board, part home page.',
    '',
    '',
    ''
  );

  return new;
exception
  when unique_violation then
    raise exception 'That username is already taken.';
end;
$$;

alter table public.profiles drop constraint if exists profiles_username_key;
alter table public.profiles drop constraint if exists profiles_username_length_check;
alter table public.profiles add constraint profiles_username_length_check check (char_length(username) >= 3);

create unique index if not exists profiles_username_unique_idx on public.profiles (username);

drop trigger if exists apply_profile_username_rules on public.profiles;
create trigger apply_profile_username_rules
before insert or update on public.profiles
for each row execute procedure public.apply_profile_username_rules();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();

drop trigger if exists set_posts_updated_at on public.posts;
create trigger set_posts_updated_at
before update on public.posts
for each row execute procedure public.set_updated_at();

drop trigger if exists set_pins_updated_at on public.pins;
create trigger set_pins_updated_at
before update on public.pins
for each row execute procedure public.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user_profile();

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.pins enable row level security;
alter table public.follows enable row level security;

drop policy if exists "profiles are public read" on public.profiles;
create policy "profiles are public read"
on public.profiles for select
using (true);

drop policy if exists "profiles owner write" on public.profiles;
create policy "profiles owner write"
on public.profiles for all
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "posts are public read" on public.posts;
create policy "posts are public read"
on public.posts for select
using (true);

drop policy if exists "posts owner write" on public.posts;
create policy "posts owner write"
on public.posts for all
using (auth.uid() = profile_id)
with check (auth.uid() = profile_id);

drop policy if exists "pins are public read" on public.pins;
create policy "pins are public read"
on public.pins for select
using (true);

drop policy if exists "pins owner write" on public.pins;
create policy "pins owner write"
on public.pins for all
using (auth.uid() = profile_id)
with check (auth.uid() = profile_id);

drop policy if exists "follows are public read" on public.follows;
create policy "follows are public read"
on public.follows for select
using (true);

drop policy if exists "followers can insert" on public.follows;
create policy "followers can insert"
on public.follows for insert
with check (auth.uid() = follower_id and follower_id <> following_id);

drop policy if exists "followers can delete" on public.follows;
create policy "followers can delete"
on public.follows for delete
using (auth.uid() = follower_id);

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "avatars public read" on storage.objects;
create policy "avatars public read"
on storage.objects for select
using (bucket_id = 'avatars');

drop policy if exists "avatars owner write" on storage.objects;
create policy "avatars owner write"
on storage.objects for all
using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1])
with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "media public read" on storage.objects;
create policy "media public read"
on storage.objects for select
using (bucket_id = 'media');

drop policy if exists "media owner write" on storage.objects;
create policy "media owner write"
on storage.objects for all
using (bucket_id = 'media' and auth.uid()::text = (storage.foldername(name))[1])
with check (bucket_id = 'media' and auth.uid()::text = (storage.foldername(name))[1]);
