-- DANGER: This script will delete all data in your public tables!

-- 1. Drop existing policies
drop policy if exists "Public profiles are viewable by everyone." on profiles;
drop policy if exists "Users can insert their own profile." on profiles;
drop policy if exists "Users can update own profile." on profiles;

drop policy if exists "Admins and Superadmins can view codes" on access_codes;
drop policy if exists "Admins and Superadmins can insert codes" on access_codes;
drop policy if exists "Admins and Superadmins can update codes" on access_codes;
drop policy if exists "Anyone can read unused codes" on access_codes;

drop policy if exists "Everyone can read settings" on app_settings;
drop policy if exists "Admins and Superadmins can update settings" on app_settings;

-- 2. Drop existing tables
drop table if exists access_codes;
drop table if exists app_settings;
drop table if exists profiles;

-- 3. Re-create 'profiles' table
create table profiles (
  id uuid references auth.users not null primary key,
  email text,
  role text check (role in ('user', 'admin', 'superadmin')) default 'user',
  plain_password text, -- WARNING: Insecure storage as requested
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table profiles enable row level security;

create policy "Public profiles are viewable by everyone." on profiles for select using ( true );
create policy "Users can insert their own profile." on profiles for insert with check ( auth.uid() = id );
create policy "Users can update own profile." on profiles for update using ( auth.uid() = id );

-- 4. Re-create 'access_codes' table
create table access_codes (
  code text primary key,
  created_by uuid references auth.users,
  is_used boolean default false,
  used_by uuid references auth.users,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table access_codes enable row level security;

create policy "Admins and Superadmins can view codes" on access_codes for select using (
  exists ( select 1 from profiles where id = auth.uid() and role in ('admin', 'superadmin') )
);
create policy "Admins and Superadmins can insert codes" on access_codes for insert with check (
  exists ( select 1 from profiles where id = auth.uid() and role in ('admin', 'superadmin') )
);
create policy "Admins and Superadmins can update codes" on access_codes for update using (
  exists ( select 1 from profiles where id = auth.uid() and role in ('admin', 'superadmin') )
);
create policy "Anyone can read unused codes" on access_codes for select using ( is_used = false );

-- 5. Re-create 'app_settings' table
create table app_settings (
  key text primary key,
  value text,
  updated_by uuid references auth.users,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table app_settings enable row level security;

create policy "Everyone can read settings" on app_settings for select using ( true );
create policy "Admins and Superadmins can update settings" on app_settings for update using (
  exists ( select 1 from profiles where id = auth.uid() and role in ('admin', 'superadmin') )
);

-- 6. Insert default settings
insert into app_settings (key, value) values ('vip_price', 'Rp 100.000');

-- 7. CLEANUP AUTH USERS (OPTIONAL - Run this only if you want to delete all users from Authentication too)
-- Note: This might fail if you don't have permissions, but usually works in SQL Editor for the project owner.
-- delete from auth.users where email like '%@test.com' or email like '%@gmail.com';
