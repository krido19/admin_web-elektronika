-- Enable pgcrypto for password hashing
create extension if not exists pgcrypto;

-- Function to allow Superadmins to update other users' passwords and roles
create or replace function public.update_user_credentials(
  target_user_id uuid,
  new_password text,
  new_role text
)
returns void
language plpgsql
security definer -- Runs with privileges of the creator (postgres)
as $$
begin
  -- 1. Check if the executing user is a superadmin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'superadmin'
  ) then
    raise exception 'Unauthorized';
  end if;

  -- 2. Update auth.users (encrypted password)
  update auth.users
  set encrypted_password = crypt(new_password, gen_salt('bf'))
  where id = target_user_id;

  -- 3. Update public.profiles (role and plain_password)
  update public.profiles
  set 
    role = new_role,
    plain_password = new_password
  where id = target_user_id;
end;
$$;
