-- Seed Questions with Subjects
INSERT INTO public.questions (grade_level, subject, type, question_text, options, correct_answer, points)
VALUES 
-- Kelas 10 - Elektronika Dasar
(10, 'Elektronika Dasar', 'multiple_choice', 'Apa fungsi utama dari kapasitor?', '["Menghambat arus", "Menyimpan muatan listrik", "Menyearahkan arus", "Menguatkan sinyal"]', 'Menyimpan muatan listrik', 10),
(10, 'Elektronika Dasar', 'multiple_choice', 'Hukum Ohm menyatakan hubungan antara...', '["Tegangan, Arus, Hambatan", "Tegangan, Daya, Waktu", "Arus, Muatan, Waktu", "Daya, Energi, Tegangan"]', 'Tegangan, Arus, Hambatan', 10),

-- Kelas 10 - Fisika
(10, 'Fisika', 'multiple_choice', 'Satuan SI untuk kuat arus listrik adalah...', '["Volt", "Ampere", "Ohm", "Watt"]', 'Ampere', 10),
(10, 'Fisika', 'essay', 'Jelaskan perbedaan antara rangkaian seri dan paralel!', '[]', '', 20),

-- Kelas 11 - Sistem Kendali
(11, 'Sistem Kendali', 'multiple_choice', 'Apa yang dimaksud dengan sistem Open Loop?', '["Sistem dengan umpan balik", "Sistem tanpa umpan balik", "Sistem otomatis penuh", "Sistem manual"]', 'Sistem tanpa umpan balik', 10),
(11, 'Sistem Kendali', 'multiple_choice', 'Komponen yang berfungsi mendeteksi besaran fisik adalah...', '["Aktuator", "Sensor", "Kontroler", "Transduser"]', 'Sensor', 10),

-- Kelas 11 - Matematika
(11, 'Matematika', 'multiple_choice', 'Turunan pertama dari f(x) = 3x^2 + 5 adalah...', '["6x", "6x + 5", "3x", "x"]', '6x', 10),

-- Kelas 12 - Pemrograman
(12, 'Pemrograman', 'multiple_choice', 'Manakah yang merupakan tipe data bilangan bulat di C++?', '["float", "int", "char", "string"]', 'int', 10),
(12, 'Pemrograman', 'multiple_choice', 'Simbol untuk operator logika AND adalah...', '["||", "&&", "!", "=="]', '&&', 10),

-- Kelas 12 - Mikrokontroler
(12, 'Mikrokontroler', 'essay', 'Sebutkan 3 contoh mikrokontroler yang populer!', '[]', '', 20);
