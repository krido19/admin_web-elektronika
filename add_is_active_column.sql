-- Add 'is_active' column to questions table
ALTER TABLE public.questions
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Update existing questions to be active by default
UPDATE public.questions
SET is_active = true
WHERE is_active IS NULL;
