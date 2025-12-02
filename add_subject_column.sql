-- Add 'subject' column to questions table
ALTER TABLE public.questions
ADD COLUMN IF NOT EXISTS subject TEXT DEFAULT 'Umum';

-- Update existing questions to have a default subject if null
UPDATE public.questions
SET subject = 'Elektronika Dasar'
WHERE subject IS NULL OR subject = 'Umum';
