-- Create profiles table to store user roles and insecure password copy
create table profiles (
  id uuid references auth.users not null primary key,
  email text,
  role text check (role in ('user', 'admin', 'superadmin')) default 'user',
  plain_password text, -- WARNING: Insecure storage as requested
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table profiles enable row level security;

-- Policies for profiles
create policy "Public profiles are viewable by everyone." on profiles for select using ( true );
create policy "Users can insert their own profile." on profiles for insert with check ( auth.uid() = id );
create policy "Users can update own profile." on profiles for update using ( auth.uid() = id );

-- Create access_codes table
create table access_codes (
  code text primary key,
  created_by uuid references auth.users,
  is_used boolean default false,
  used_by uuid references auth.users,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table access_codes enable row level security;

-- Policies for access_codes
create policy "Admins and Superadmins can view codes" on access_codes for select using (
  exists ( select 1 from profiles where id = auth.uid() and role in ('admin', 'superadmin') )
);
create policy "Admins and Superadmins can insert codes" on access_codes for insert with check (
  exists ( select 1 from profiles where id = auth.uid() and role in ('admin', 'superadmin') )
);
create policy "Admins and Superadmins can update codes" on access_codes for update using (
  exists ( select 1 from profiles where id = auth.uid() and role in ('admin', 'superadmin') )
);
-- Allow anyone to read a code to validate it during signup (or restrict to server-side function if strict, but client-side read is easier for now)
create policy "Anyone can read unused codes" on access_codes for select using ( is_used = false );


-- Create app_settings table
create table app_settings (
  key text primary key,
  value text,
  updated_by uuid references auth.users,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Enable RLS
alter table app_settings enable row level security;

-- Policies for app_settings
create policy "Everyone can read settings" on app_settings for select using ( true );
create policy "Admins and Superadmins can update settings" on app_settings for update using (
  exists ( select 1 from profiles where id = auth.uid() and role in ('admin', 'superadmin') )
);

-- Insert default settings
insert into app_settings (key, value) values ('vip_price', 'Rp 100.000');
