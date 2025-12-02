-- Create Superadmin User Manually
-- Run this in the Supabase SQL Editor

INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'super.admin.final@gmail.com',
  '$2b$10$W9Oa3eA8ZbJAqHoJSHF5P.s2pQw6otStDLXsKdIHIdD6x8/ULLica', -- Hash for 'password123'
  now(), -- Auto-confirm email
  '{"provider":"email","providers":["email"]}',
  '{"role": "superadmin", "plain_password": "password123"}',
  now(),
  now(),
  '',
  '',
  '',
  ''
);

-- The trigger 'on_auth_user_created' should automatically create the profile.
-- If it doesn't, you can uncomment and run this (but check the ID first):
-- INSERT INTO public.profiles (id, email, role, plain_password) 
-- SELECT id, email, 'superadmin', 'password123' FROM auth.users WHERE email = 'super.admin.final@gmail.com';
