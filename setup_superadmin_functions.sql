-- Setup Superadmin Functions (RPCs)
-- Run this script to enable Edit and Delete User functionality

-- 1. Enable pgcrypto for password hashing
create extension if not exists pgcrypto;

-- 2. Function to Update User Credentials (Edit User)
create or replace function public.update_user_credentials(
  target_user_id uuid,
  new_password text,
  new_role text
)
returns void
language plpgsql
security definer
as $$
begin
  -- Check if superadmin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'superadmin'
  ) then
    raise exception 'Unauthorized';
  end if;

  -- Update auth.users (encrypted password)
  update auth.users
  set encrypted_password = crypt(new_password, gen_salt('bf'))
  where id = target_user_id;

  -- Update public.profiles
  update public.profiles
  set 
    role = new_role,
    plain_password = new_password
  where id = target_user_id;
end;
$$;

-- 3. Function to Delete User
create or replace function public.delete_user(
  target_user_id uuid
)
returns void
language plpgsql
security definer
as $$
begin
  -- Check if superadmin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'superadmin'
  ) then
    raise exception 'Unauthorized';
  end if;

  -- Delete from auth.users (Cascades to profiles if constraint exists)
  delete from auth.users
  where id = target_user_id;
end;
$$;
