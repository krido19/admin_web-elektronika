import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabase';
import Button from '../components/Button';
import Input from '../components/Input';
import ThemeToggle from '../components/ThemeToggle';
import { Trash2, Copy, RefreshCw, Eye, EyeOff } from 'lucide-react';

const DashboardSuperadmin = () => {
    const { user, logout } = useAuth();
    const [codes, setCodes] = useState([]);
    const [users, setUsers] = useState([]);
    const [vipPrice, setVipPrice] = useState('');
    const [loading, setLoading] = useState(false);
    const [priceLoading, setPriceLoading] = useState(false);
    const [showPasswords, setShowPasswords] = useState({}); // Map of userId -> boolean

    useEffect(() => {
        fetchCodes();
        fetchPrice();
        fetchUsers();
    }, []);

    const fetchCodes = async () => {
        const { data } = await supabase
            .from('access_codes')
            .select('*, used_by_profile:profiles!used_by(email)')
            .order('created_at', { ascending: false });
        if (data) setCodes(data);
    };

    const fetchUsers = async () => {
        const { data } = await supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: false });
        if (data) setUsers(data);
    };

    const fetchPrice = async () => {
        const { data } = await supabase
            .from('app_settings')
            .select('value')
            .eq('key', 'vip_price')
            .single();
        if (data) setVipPrice(data.value);
    };

    const generateCode = async () => {
        setLoading(true);
        const code = Math.random().toString(36).substring(2, 10).toUpperCase();
        const { error } = await supabase
            .from('access_codes')
            .insert([{ code, created_by: user.id }]);

        if (!error) fetchCodes();
        setLoading(false);
    };

    const updatePrice = async () => {
        setPriceLoading(true);
        await supabase
            .from('app_settings')
            .upsert({ key: 'vip_price', value: vipPrice, updated_by: user.id });
        setPriceLoading(false);
        alert('Price updated!');
    };

    const deleteCode = async (code) => {
        if (!confirm('Are you sure?')) return;
        await supabase.from('access_codes').delete().eq('code', code);
        fetchCodes();
    };

    const copyCode = (code) => {
        navigator.clipboard.writeText(code);
        alert('Code copied!');
    };

    const togglePasswordVisibility = (userId) => {
        setShowPasswords(prev => ({ ...prev, [userId]: !prev[userId] }));
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6 transition-colors duration-300">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Superadmin Dashboard</h1>
                    <p className="text-sm text-rose-600 dark:text-rose-400">Full System Access</p>
                </div>
                <div className="flex gap-2">
                    <ThemeToggle />
                    <Button variant="secondary" onClick={logout}>Logout</Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {/* Generate Code */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-lg">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Access Codes</h2>
                    <Button onClick={generateCode} disabled={loading} className="w-full">
                        {loading ? 'Generating...' : 'Generate New Code'}
                    </Button>
                </div>

                {/* VIP Price */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-lg">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">VIP Price</h2>
                    <div className="flex gap-2">
                        <Input
                            value={vipPrice}
                            onChange={(e) => setVipPrice(e.target.value)}
                            className="flex-1"
                        />
                        <Button onClick={updatePrice} disabled={priceLoading}>
                            Save
                        </Button>
                    </div>
                </div>
            </div>

            {/* User Passwords Section (Superadmin Only) */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden mb-8 border border-rose-200 dark:border-rose-900/30">
                <div className="p-6 border-b border-gray-100 dark:border-gray-700 bg-rose-50 dark:bg-rose-900/10">
                    <h2 className="text-lg font-bold text-rose-700 dark:text-rose-400">User Credentials Database</h2>
                    <p className="text-xs text-rose-500">Confidential Information</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400 text-sm">
                            <tr>
                                <th className="p-4">Email</th>
                                <th className="p-4">Role</th>
                                <th className="p-4">Password</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {users.map((u) => (
                                <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                    <td className="p-4 text-gray-900 dark:text-white">{u.email}</td>
                                    <td className="p-4">
                                        <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">{u.role}</span>
                                    </td>
                                    <td className="p-4 flex items-center gap-2">
                                        <span className="font-mono text-sm text-gray-600 dark:text-gray-400">
                                            {showPasswords[u.id] ? u.plain_password : '••••••••'}
                                        </span>
                                        <button
                                            onClick={() => togglePasswordVisibility(u.id)}
                                            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                                        >
                                            {showPasswords[u.id] ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Codes List */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
                <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Generated Codes</h2>
                    <button onClick={fetchCodes} className="text-gray-500 hover:text-indigo-600">
                        <RefreshCw size={20} />
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400 text-sm">
                            <tr>
                                <th className="p-4">Code</th>
                                <th className="p-4">Status</th>
                                <th className="p-4">Used By</th>
                                <th className="p-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {codes.map((item) => (
                                <tr key={item.code} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                    <td className="p-4 font-mono text-indigo-600 dark:text-indigo-400 font-medium">
                                        {item.code}
                                    </td>
                                    <td className="p-4">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${item.is_used
                                            ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                            : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                            }`}>
                                            {item.is_used ? 'Used' : 'Available'}
                                        </span>
                                    </td>
                                    <td className="p-4 text-gray-600 dark:text-gray-400 text-sm">
                                        {item.used_by_profile?.email || '-'}
                                    </td>
                                    <td className="p-4 flex gap-2">
                                        <button onClick={() => copyCode(item.code)} className="p-2 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400">
                                            <Copy size={18} />
                                        </button>
                                        <button onClick={() => deleteCode(item.code)} className="p-2 text-gray-500 hover:text-red-600 dark:hover:text-red-400">
                                            <Trash2 size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default DashboardSuperadmin;
