-- Update delete_user to allow admins
create or replace function public.delete_user(
  target_user_id uuid
)
returns void
language plpgsql
security definer
as $$
begin
  -- 1. Check if the executing user is a superadmin OR admin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and (role = 'superadmin' or role = 'admin')
  ) then
    raise exception 'Unauthorized';
  end if;

  -- 2. Delete from auth.users (Cascades to profiles)
  delete from auth.users
  where id = target_user_id;
end;
$$;

-- Update update_user_credentials to allow admins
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
  -- 1. Check if the executing user is a superadmin OR admin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and (role = 'superadmin' or role = 'admin')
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
