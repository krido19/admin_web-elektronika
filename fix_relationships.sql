-- Fix Foreign Key Relationship for Access Codes
-- Run this in Supabase SQL Editor

-- 1. Drop the incorrect foreign key (referencing auth.users)
ALTER TABLE public.access_codes
DROP CONSTRAINT IF EXISTS access_codes_used_by_fkey;

-- 2. Add the correct foreign key (referencing public.profiles)
ALTER TABLE public.access_codes
ADD CONSTRAINT access_codes_used_by_fkey
FOREIGN KEY (used_by)
REFERENCES public.profiles(id)
ON DELETE SET NULL;
