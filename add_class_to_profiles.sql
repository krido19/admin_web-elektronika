ALTER TABLE profiles ADD COLUMN IF NOT EXISTS class text;

-- Update the handle_new_user function to include class
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, role, plain_password, class)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'user'),
    coalesce(new.raw_user_meta_data->>'plain_password', ''),
    coalesce(new.raw_user_meta_data->>'class', '')
  );
  return new;
end;
$$ language plpgsql security definer;
