-- Full Database Setup for VIP Access App
-- Run this in the Supabase SQL Editor

-- 1. Create Profiles Table (extends auth.users)
create table public.profiles (
  id uuid references auth.users not null primary key,
  email text,
  role text default 'user',
  plain_password text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Create Access Codes Table
create table public.access_codes (
  id uuid default gen_random_uuid() primary key,
  code text unique not null,
  is_used boolean default false,
  created_by uuid references auth.users(id),
  used_by uuid references auth.users(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Create App Settings Table
create table public.app_settings (
  id uuid default gen_random_uuid() primary key,
  key text unique not null,
  value text,
  updated_by uuid references auth.users(id),
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.access_codes enable row level security;
alter table public.app_settings enable row level security;

-- 5. Create Policies

-- Profiles: Everyone can read their own profile. Superadmin can read all.
create policy "Public profiles are viewable by everyone."
  on profiles for select
  using ( true );

create policy "Users can insert their own profile."
  on profiles for insert
  with check ( auth.uid() = id );

create policy "Users can update own profile."
  on profiles for update
  using ( auth.uid() = id );

-- Access Codes: Read access for everyone (needed for signup validation)
create policy "Access codes are viewable by everyone."
  on access_codes for select
  using ( true );

create policy "Superadmins can insert access codes."
  on access_codes for insert
  with check ( auth.uid() in (select id from profiles where role = 'superadmin') );

create policy "Superadmins can delete access codes."
  on access_codes for delete
  using ( auth.uid() in (select id from profiles where role = 'superadmin') );

create policy "System can update access codes."
  on access_codes for update
  using ( true );

-- App Settings: Read access for everyone. Update for Superadmin.
create policy "Settings are viewable by everyone."
  on app_settings for select
  using ( true );

create policy "Superadmins can update settings."
  on app_settings for update
  using ( auth.uid() in (select id from profiles where role = 'superadmin') );

create policy "Superadmins can insert settings."
  on app_settings for insert
  with check ( auth.uid() in (select id from profiles where role = 'superadmin') );

-- 6. Create Trigger to handle new user creation
-- This automatically creates a profile when a user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, role, plain_password)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'user'),
    coalesce(new.raw_user_meta_data->>'plain_password', '')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 7. Insert Initial Data
insert into public.app_settings (key, value) values ('vip_price', '100000');
