import { useState } from 'react';
import { supabase } from '../supabase';
import Button from '../components/Button';

const SeedUsers = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false);

    const addLog = (msg) => setLogs(prev => [...prev, msg]);

    const createAccount = async (email, password, role) => {
        addLog(`Creating ${role} (${email})...`);

        // 1. SignUp with Metadata
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    role: role,
                    plain_password: password
                }
            }
        });

        if (authError) {
            addLog(`Error creating ${email}: ${authError.message}`);
            return false;
        }

        if (!authData.user) {
            addLog(`Please confirm email for ${email} if required.`);
            return false;
        }

        addLog(`Success! Created ${role}.`);

        // 3. Logout
        await supabase.auth.signOut();
        return true;
    };

    const handleSeed = async () => {
        setLoading(true);
        setLogs([]);

        // Ensure we are logged out first
        await supabase.auth.signOut();

        // Create ONLY Superadmin
        await createAccount('super.admin.final@gmail.com', 'password123', 'superadmin');

        setLoading(false);
        addLog('--- DONE ---');
    };

    return (
        <div className="min-h-screen bg-gray-900 text-white p-8 flex flex-col items-center">
            <h1 className="text-3xl font-bold mb-6">Seed Database</h1>
            <div className="max-w-md w-full bg-gray-800 p-6 rounded-xl shadow-lg">
                <p className="mb-4 text-gray-300">
                    This will create 1 Superadmin account:
                    <ul className="list-disc list-inside mt-2 ml-2 text-sm">
                        <li>super.admin.final@gmail.com / password123</li>
                    </ul>
                </p>

                <div className="bg-yellow-900/30 border border-yellow-700 p-3 rounded mb-6 text-sm text-yellow-200">
                    <strong>Requirement:</strong> Must run <code>setup_trigger.sql</code> first.
                </div>

                <Button onClick={handleSeed} disabled={loading} className="w-full mb-6">
                    {loading ? 'Create Superadmin' : 'Create Superadmin'}
                </Button>

                <div className="bg-black p-4 rounded font-mono text-xs h-64 overflow-y-auto border border-gray-700">
                    {logs.map((log, i) => (
                        <div key={i} className="mb-1">{log}</div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default SeedUsers;
