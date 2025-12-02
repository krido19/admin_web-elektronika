import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing env vars')
    process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function test() {
    console.log('Testing connection...')
    const userId = '3b91ddde-bb1b-4294-9aee-ee47cc841b8f'

    const start = Date.now()
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', userId)
            .single()

        const duration = Date.now() - start
        console.log(`Request took ${duration}ms`)

        if (error) {
            console.error('Error:', error)
        } else {
            console.log('Data:', data)
        }
    } catch (e) {
        console.error('Exception:', e)
    }
}

test()
