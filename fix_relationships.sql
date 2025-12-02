-- Fix Foreign Key Relationships for Access Codes
-- We need to reference public.profiles instead of auth.users so Supabase can join them in the API.

-- 1. Drop existing foreign keys (referencing auth.users)
ALTER TABLE public.access_codes
DROP CONSTRAINT IF EXISTS access_codes_used_by_fkey,
DROP CONSTRAINT IF EXISTS access_codes_created_by_fkey;

-- 2. Add new foreign keys (referencing public.profiles)
ALTER TABLE public.access_codes
ADD CONSTRAINT access_codes_used_by_fkey
FOREIGN KEY (used_by)
REFERENCES public.profiles(id)
ON DELETE SET NULL,

ADD CONSTRAINT access_codes_created_by_fkey
FOREIGN KEY (created_by)
REFERENCES public.profiles(id)
ON DELETE SET NULL;
