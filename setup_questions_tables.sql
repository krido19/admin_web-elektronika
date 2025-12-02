-- Create Questions Table
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    grade_level INTEGER NOT NULL CHECK (grade_level IN (10, 11, 12)),
    question_text TEXT NOT NULL,
    question_image_url TEXT,
    options JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of strings
    correct_answer TEXT NOT NULL,
    points INTEGER DEFAULT 10,
    type TEXT NOT NULL CHECK (type IN ('multiple_choice', 'essay')),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create Test Results Table
CREATE TABLE IF NOT EXISTS public.test_results (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    grade_level INTEGER NOT NULL,
    score INTEGER NOT NULL,
    answers JSONB NOT NULL DEFAULT '{}'::jsonb, -- Store full answers
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_results ENABLE ROW LEVEL SECURITY;

-- Policies for Questions
-- Everyone (authenticated) can read questions
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.questions;
CREATE POLICY "Enable read access for authenticated users" ON public.questions
    FOR SELECT
    TO authenticated
    USING (true);

-- Only Admins/Superadmins can insert/update/delete (Assuming you have a way to check role, or just open for now for seeding)
-- For now, let's allow authenticated users to read. Writing is restricted.
-- If you have a custom claim or profile role check, add it here. 
-- For simplicity in this script, we'll assume manual management or future admin dashboard integration.

-- Policies for Test Results
-- Users can insert their own results
DROP POLICY IF EXISTS "Users can insert their own results" ON public.test_results;
CREATE POLICY "Users can insert their own results" ON public.test_results
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- Users can read their own results
DROP POLICY IF EXISTS "Users can read own results" ON public.test_results;
CREATE POLICY "Users can read own results" ON public.test_results
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

-- Admins can read all results (Placeholder for admin logic, usually involves joining profiles)
-- CREATE POLICY "Admins can read all results" ... 

-- SEED DATA (Dummy Questions)
INSERT INTO public.questions (grade_level, type, question_text, options, correct_answer, points)
VALUES 
(10, 'multiple_choice', 'Apa satuan dari hambatan listrik?', '["Ampere", "Volt", "Ohm", "Watt"]', 'Ohm', 10),
(10, 'multiple_choice', 'Komponen elektronika yang berfungsi sebagai penyearah arus adalah...', '["Resistor", "Kapasitor", "Dioda", "Transistor"]', 'Dioda', 10),
(10, 'essay', 'Jelaskan fungsi dari Resistor dalam rangkaian elektronika!', '[]', '', 20),
(11, 'multiple_choice', 'Gerbang logika yang menghasilkan output 1 jika semua inputnya 1 adalah...', '["OR", "AND", "NOT", "NAND"]', 'AND', 10),
(11, 'multiple_choice', 'IC 555 sering digunakan sebagai...', '["Amplifier", "Timer", "Regulator", "Sensor"]', 'Timer', 10),
(12, 'multiple_choice', 'Mikrokontroler Arduino menggunakan bahasa pemrograman berbasis...', '["Python", "Java", "C++", "Pascal"]', 'C++', 10),
(12, 'multiple_choice', 'Sistem kendali loop tertutup (closed loop) memiliki ciri khas adanya...', '["Input", "Process", "Output", "Feedback"]', 'Feedback', 10);
