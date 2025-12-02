-- Fix Foreign Key on Profiles to allow User Deletion
-- We need to change the foreign key to ON DELETE CASCADE

-- 1. Drop the existing foreign key constraint
-- Note: The name might vary, so we try the standard name first.
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- 2. Add the new foreign key with ON DELETE CASCADE
ALTER TABLE public.profiles
ADD CONSTRAINT profiles_id_fkey
FOREIGN KEY (id)
REFERENCES auth.users(id)
ON DELETE CASCADE;
