import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, supabaseUrl, supabaseKey } from '../supabase';
import { createClient } from '@supabase/supabase-js';
import Button from '../components/Button';
import Input from '../components/Input';
import ThemeToggle from '../components/ThemeToggle';
import ManageQuestions from '../components/ManageQuestions';
import ManageStudents from '../components/ManageStudents';
import { Trash2, Copy, RefreshCw, BookOpen, Key, Users } from 'lucide-react';

const DashboardAdmin = () => {
    const { user, logout } = useAuth();
    const [activeTab, setActiveTab] = useState('codes'); // 'codes' | 'questions' | 'users'
    const [codes, setCodes] = useState([]);
    const [vipPrice, setVipPrice] = useState('');
    const [loading, setLoading] = useState(false);
    const [priceLoading, setPriceLoading] = useState(false);

    useEffect(() => {
        fetchCodes();
        fetchPrice();
    }, []);

    const fetchCodes = async () => {
        const { data } = await supabase
            .from('access_codes')
            .select('*, used_by_profile:profiles!used_by(email)')
            .order('created_at', { ascending: false });
        if (data) setCodes(data);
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



    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6 transition-colors duration-300">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Panel Guru</p>
                </div>
                <div className="flex gap-2">
                    <ThemeToggle />
                    <Button variant="secondary" onClick={logout}>Logout</Button>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-4 mb-8 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
                <button
                    onClick={() => setActiveTab('codes')}
                    className={`pb-4 px-2 flex items-center gap-2 font-medium transition-colors whitespace-nowrap ${activeTab === 'codes'
                        ? 'text-indigo-600 border-b-2 border-indigo-600'
                        : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
                        }`}
                >
                    <Key size={20} /> Access Codes
                </button>
                <button
                    onClick={() => setActiveTab('questions')}
                    className={`pb-4 px-2 flex items-center gap-2 font-medium transition-colors whitespace-nowrap ${activeTab === 'questions'
                        ? 'text-indigo-600 border-b-2 border-indigo-600'
                        : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
                        }`}
                >
                    <BookOpen size={20} /> Bank Soal
                </button>
                <button
                    onClick={() => setActiveTab('users')}
                    className={`pb-4 px-2 flex items-center gap-2 font-medium transition-colors whitespace-nowrap ${activeTab === 'users'
                        ? 'text-indigo-600 border-b-2 border-indigo-600'
                        : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
                        }`}
                >
                    <Users size={20} /> Kelola Siswa
                </button>
            </div>

            {activeTab === 'questions' && <ManageQuestions />}

            {activeTab === 'users' && <ManageStudents />}

            {activeTab === 'codes' && (
                <>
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
                                    {codes.length === 0 && (
                                        <tr>
                                            <td colSpan="4" className="p-8 text-center text-gray-500">No codes generated yet.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}


        </div>
    );
};

export default DashboardAdmin;
