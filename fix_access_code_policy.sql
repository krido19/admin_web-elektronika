-- Allow Admins (in addition to Superadmins) to generate access codes

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Superadmins can insert access codes." ON public.access_codes;
DROP POLICY IF EXISTS "Superadmins can delete access codes." ON public.access_codes;

-- Create new policies including 'admin' role
CREATE POLICY "Admins and Superadmins can insert access codes."
  ON public.access_codes
  FOR INSERT
  WITH CHECK (
    auth.uid() IN (
      SELECT id FROM public.profiles WHERE role IN ('superadmin', 'admin')
    )
  );

CREATE POLICY "Admins and Superadmins can delete access codes."
  ON public.access_codes
  FOR DELETE
  USING (
    auth.uid() IN (
      SELECT id FROM public.profiles WHERE role IN ('superadmin', 'admin')
    )
  );
