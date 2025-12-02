import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing Supabase credentials');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkUsers() {
    const { data, error } = await supabase
        .from('profiles')
        .select('email, class, role')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching users:', error);
        return;
    }

    console.log('Total users:', data.length);
    data.forEach(u => {
        console.log(`Email: ${u.email}, Class: '${u.class}', Role: ${u.role}`);
    });
}

checkUsers();
