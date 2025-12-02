-- FINAL FIX FOR DELETE USER
-- Run this script to fix the "Delete User" functionality completely.

-- 1. Fix Foreign Key Constraint (Dynamic Drop)
DO $$
DECLARE
    r RECORD;
BEGIN
    -- Find the constraint name for the foreign key on profiles.id
    FOR r IN (
        SELECT constraint_name
        FROM information_schema.table_constraints
        WHERE table_name = 'profiles'
        AND constraint_type = 'FOREIGN KEY'
    ) LOOP
        EXECUTE 'ALTER TABLE public.profiles DROP CONSTRAINT ' || quote_ident(r.constraint_name);
    END LOOP;
END $$;

-- Re-add the constraint with ON DELETE CASCADE
ALTER TABLE public.profiles
ADD CONSTRAINT profiles_id_fkey
FOREIGN KEY (id)
REFERENCES auth.users(id)
ON DELETE CASCADE;

-- 2. Enable pgcrypto
create extension if not exists pgcrypto;

-- 3. Re-create Delete Function (Robust)
DROP FUNCTION IF EXISTS public.delete_user(uuid);

CREATE OR REPLACE FUNCTION public.delete_user(target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if superadmin
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'superadmin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Delete from auth.users (Cascades to profiles)
  DELETE FROM auth.users
  WHERE id = target_user_id;
END;
$$;

-- 4. Re-create Update Function (Robust)
DROP FUNCTION IF EXISTS public.update_user_credentials(uuid, text, text);

CREATE OR REPLACE FUNCTION public.update_user_credentials(
  target_user_id uuid,
  new_password text,
  new_role text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if superadmin
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'superadmin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Update auth.users
  UPDATE auth.users
  SET encrypted_password = crypt(new_password, gen_salt('bf'))
  WHERE id = target_user_id;

  -- Update profiles
  UPDATE public.profiles
  SET 
    role = new_role,
    plain_password = new_password
  WHERE id = target_user_id;
END;
$$;
