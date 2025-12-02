-- DANGEROUS: This will delete ALL users and their related data
-- Run this in the Supabase SQL Editor

-- 1. Remove references from access_codes to avoid foreign key constraint errors
-- We set created_by and used_by to NULL so we can keep the codes but remove the user link
UPDATE public.access_codes SET created_by = NULL, used_by = NULL, is_used = false;

-- 2. Delete from public profiles
DELETE FROM public.profiles;

-- 3. Delete from auth.users
DELETE FROM auth.users;
