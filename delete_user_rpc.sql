-- Function to allow Superadmins to delete users
create or replace function public.delete_user(
  target_user_id uuid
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

  -- 2. Delete from auth.users (Cascades to profiles)
  delete from auth.users
  where id = target_user_id;
end;
$$;
