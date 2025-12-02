import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, supabaseUrl, supabaseKey } from '../supabase';
import { createClient } from '@supabase/supabase-js';
import Button from '../components/Button';
import Input from '../components/Input';
import ThemeToggle from '../components/ThemeToggle';
import { Trash2, Copy, RefreshCw, Eye, EyeOff, Plus, Edit, X } from 'lucide-react';

const DashboardSuperadmin = () => {
    const { user, logout } = useAuth();
    const [codes, setCodes] = useState([]);
    const [users, setUsers] = useState([]);
    const [vipPrice, setVipPrice] = useState('');
    const [loading, setLoading] = useState(false);
    const [priceLoading, setPriceLoading] = useState(false);
    const [showPasswords, setShowPasswords] = useState({}); // Map of userId -> boolean

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState('add'); // 'add' or 'edit'
    const [selectedUser, setSelectedUser] = useState(null);
    const [formData, setFormData] = useState({ email: '', password: '', role: 'user' });
    const [modalLoading, setModalLoading] = useState(false);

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

    // --- User Management Logic ---

    const openAddModal = () => {
        setModalMode('add');
        setFormData({ email: '', password: '', role: 'user' });
        setIsModalOpen(true);
    };

    const openEditModal = (u) => {
        setModalMode('edit');
        setSelectedUser(u);
        setFormData({ email: u.email, password: u.plain_password || '', role: u.role });
        setIsModalOpen(true);
    };

    const handleSaveUser = async (e) => {
        e.preventDefault();
        setModalLoading(true);

        try {
            if (modalMode === 'add') {
                // Create a temporary client to avoid logging out the superadmin
                const tempClient = createClient(supabaseUrl, supabaseKey, {
                    auth: {
                        persistSession: false // Prevent overwriting the current session
                    }
                });

                const { data, error } = await tempClient.auth.signUp({
                    email: formData.email,
                    password: formData.password,
                    options: {
                        data: {
                            role: formData.role,
                            plain_password: formData.password
                        }
                    }
                });

                if (error) throw error;
                if (!data.user) throw new Error('Failed to create user');

                alert('✅ User created successfully!');

            } else {
                // Edit existing user using RPC
                const { error } = await supabase.rpc('update_user_credentials', {
                    target_user_id: selectedUser.id,
                    new_password: formData.password,
                    new_role: formData.role
                });

                if (error) throw error;
                alert('✅ User updated successfully!');
            }

            setIsModalOpen(false);
            fetchUsers();

        } catch (err) {
            alert('❌ Error: ' + err.message);
        } finally {
            setModalLoading(false);
        }
    };

    // Delete Modal State
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);

    const handleDeleteClick = (userId) => {
        setUserToDelete(userId);
        setIsDeleteModalOpen(true);
    };

    const confirmDeleteUser = async () => {
        if (!userToDelete) return;
        setModalLoading(true);

        try {
            console.log('Calling delete_user RPC for:', userToDelete);
            const { error } = await supabase.rpc('delete_user', {
                target_user_id: userToDelete
            });

            if (error) throw error;

            alert('✅ User deleted successfully!');
            fetchUsers();
            setIsDeleteModalOpen(false);
        } catch (err) {
            console.error('Error deleting:', err);
            alert('❌ Error deleting user: ' + err.message);
        } finally {
            setModalLoading(false);
            setUserToDelete(null);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6 transition-colors duration-300">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Superadmin Dashboard</h1>
                    <p className="text-sm text-rose-600 dark:text-rose-400">Full System Access</p>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <ThemeToggle />
                    <Button variant="secondary" onClick={logout} className="flex-1 md:flex-none justify-center">Logout</Button>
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
                <div className="p-6 border-b border-gray-100 dark:border-gray-700 bg-rose-50 dark:bg-rose-900/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h2 className="text-lg font-bold text-rose-700 dark:text-rose-400">User Credentials Database</h2>
                        <p className="text-xs text-rose-500">Confidential Information</p>
                    </div>
                    <Button onClick={openAddModal} className="flex items-center justify-center gap-2 text-sm bg-rose-600 hover:bg-rose-700 w-full md:w-auto">
                        <Plus size={16} /> Add User
                    </Button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400 text-sm">
                            <tr>
                                <th className="p-4">Email</th>
                                <th className="p-4">Role</th>
                                <th className="p-4">Password</th>
                                <th className="p-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {users.map((u) => (
                                <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                    <td className="p-4 text-gray-900 dark:text-white">{u.email}</td>
                                    <td className="p-4">
                                        <span className={`px-2 py-1 rounded text-xs font-medium ${u.role === 'superadmin'
                                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                                            : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                                            }`}>
                                            {u.role}
                                        </span>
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
                                    <td className="p-4 flex gap-2">
                                        <button
                                            onClick={() => openEditModal(u)}
                                            className="p-2 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400"
                                            title="Edit User"
                                        >
                                            <Edit size={18} />
                                        </button>
                                        {u.id !== user.id && ( // Prevent self-deletion
                                            <button
                                                onClick={() => handleDeleteClick(u.id)}
                                                className="p-2 text-gray-500 hover:text-red-600 dark:hover:text-red-400"
                                                title="Delete User"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        )}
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

            {/* Add/Edit User Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                                {modalMode === 'add' ? 'Add New User' : 'Edit User'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleSaveUser} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                                <Input
                                    type="email"
                                    required
                                    value={formData.email}
                                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                                    disabled={modalMode === 'edit'} // Email cannot be changed easily
                                    className={modalMode === 'edit' ? 'opacity-50 cursor-not-allowed' : ''}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password</label>
                                <Input
                                    type="text"
                                    required
                                    value={formData.password}
                                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                                    placeholder="Enter password"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Role</label>
                                <select
                                    value={formData.role}
                                    onChange={e => setFormData({ ...formData, role: e.target.value })}
                                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                                >
                                    <option value="user">User</option>
                                    <option value="admin">Admin (Guru)</option>
                                    <option value="superadmin">Superadmin</option>
                                </select>
                            </div>
                            <div className="pt-4">
                                <Button type="submit" disabled={modalLoading} className="w-full">
                                    {modalLoading ? 'Saving...' : 'Save User'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {isDeleteModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
                        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Trash2 size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete User?</h3>
                        <p className="text-gray-500 dark:text-gray-400 mb-6">
                            Are you sure you want to delete this user? This action cannot be undone.
                        </p>
                        <div className="flex gap-3">
                            <Button
                                variant="secondary"
                                onClick={() => setIsDeleteModalOpen(false)}
                                className="flex-1"
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={confirmDeleteUser}
                                disabled={modalLoading}
                                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                            >
                                {modalLoading ? 'Deleting...' : 'Delete'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DashboardSuperadmin;
