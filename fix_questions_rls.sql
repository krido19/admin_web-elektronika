-- Ensure is_active column exists
ALTER TABLE public.questions
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Enable RLS
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.questions;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.questions;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON public.questions;
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON public.questions;

-- Create comprehensive policies
-- 1. READ: All authenticated users can read questions
CREATE POLICY "Enable read access for authenticated users" ON public.questions
    FOR SELECT
    TO authenticated
    USING (true);

-- 2. INSERT: Authenticated users (Admins) can insert
CREATE POLICY "Enable insert for authenticated users" ON public.questions
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- 3. UPDATE: Authenticated users (Admins) can update (needed for Hide/Show)
CREATE POLICY "Enable update for authenticated users" ON public.questions
    FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- 4. DELETE: Authenticated users (Admins) can delete
CREATE POLICY "Enable delete for authenticated users" ON public.questions
    FOR DELETE
    TO authenticated
    USING (true);
