import { useState, useEffect } from 'react';
import { supabase, supabaseUrl, supabaseKey } from '../supabase';
import { createClient } from '@supabase/supabase-js';
import Button from './Button';
import Input from './Input';
import * as XLSX from 'xlsx';
import { Trash2, Plus, Edit, X, Eye, EyeOff, FileText, RefreshCw, Users, ChevronRight, ArrowLeft } from 'lucide-react';

const ManageStudents = () => {
    const [usersList, setUsersList] = useState([]);
    const [loading, setLoading] = useState(false);

    // Navigation State
    const [view, setView] = useState('grades'); // 'grades' | 'students'
    const [selectedGrade, setSelectedGrade] = useState(null);

    // User Management State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState('add');
    const [selectedUser, setSelectedUser] = useState(null);
    const [formData, setFormData] = useState({ email: '', password: '', role: 'user', class: '' });
    const [modalLoading, setModalLoading] = useState(false);
    const [showPasswords, setShowPasswords] = useState({});

    // Excel Import State
    const [importing, setImporting] = useState(false);
    const [importProgress, setImportProgress] = useState('');

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        // Admins can only see 'user' role
        const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('role', 'user')
            .order('created_at', { ascending: false });

        if (data) setUsersList(data);
        setLoading(false);
    };

    const getFilteredUsers = () => {
        if (!selectedGrade) return [];

        const gradeStr = selectedGrade.toString();
        const romanGrade = gradeStr === '10' ? 'X' : gradeStr === '11' ? 'XI' : 'XII';

        return usersList.filter(u => {
            const userClass = (u.class || '').toUpperCase();

            // Match if class starts with the grade (e.g. "10 TAV", "X TAV")
            // OR if the grade appears as a whole word (e.g. "KELAS 10", "KELAS X")
            // \b ensures we don't match "11" when looking for "1", or "XI" when looking for "X"
            const digitMatch = userClass.startsWith(gradeStr) || new RegExp(`\\b${gradeStr}\\b`).test(userClass);
            const romanMatch = userClass.startsWith(romanGrade) || new RegExp(`\\b${romanGrade}\\b`).test(userClass);

            return digitMatch || romanMatch;
        });
    };

    const handleGradeClick = (grade) => {
        setSelectedGrade(grade);
        setView('students');
    };

    const handleBack = () => {
        setView('grades');
        setSelectedGrade(null);
    };

    // --- User Management Logic ---

    const togglePasswordVisibility = (userId) => {
        setShowPasswords(prev => ({ ...prev, [userId]: !prev[userId] }));
    };

    const openAddModal = () => {
        setModalMode('add');
        // Pre-fill class based on selected grade if possible, or leave empty but hint it
        const defaultClass = selectedGrade === 10 ? 'X ' : selectedGrade === 11 ? 'XI ' : 'XII ';
        setFormData({ email: '', password: '', role: 'user', class: defaultClass });
        setIsModalOpen(true);
    };

    const openEditModal = (u) => {
        setModalMode('edit');
        setSelectedUser(u);
        setFormData({ email: u.email, password: u.plain_password || '', role: 'user', class: u.class || '' });
        setIsModalOpen(true);
    };

    const handleSaveUser = async (e) => {
        e.preventDefault();
        setModalLoading(true);

        try {
            if (modalMode === 'add') {
                // Create a temporary client to avoid logging out the admin
                const tempClient = createClient(supabaseUrl, supabaseKey, {
                    auth: { persistSession: false }
                });

                const { data, error } = await tempClient.auth.signUp({
                    email: formData.email,
                    password: formData.password,
                    options: {
                        data: {
                            role: 'user',
                            plain_password: formData.password,
                            class: formData.class
                        }
                    }
                });

                if (error) throw error;
                if (!data.user) throw new Error('Failed to create user');

                alert('✅ Siswa berhasil ditambahkan!');

            } else {
                // Edit existing user using RPC
                const { error } = await supabase.rpc('update_user_credentials', {
                    target_user_id: selectedUser.id,
                    new_password: formData.password,
                    new_role: 'user'
                });

                // Update profile data (class) separately
                const { error: profileError } = await supabase
                    .from('profiles')
                    .update({ class: formData.class })
                    .eq('id', selectedUser.id);

                if (profileError) throw profileError;
                if (error) throw error;
                alert('✅ Data siswa berhasil diperbarui!');
            }

            setIsModalOpen(false);
            fetchUsers();

        } catch (err) {
            alert('❌ Error: ' + err.message);
        } finally {
            setModalLoading(false);
        }
    };

    const handleDeleteUser = async (userId) => {
        if (!confirm('⚠️ Apakah anda yakin ingin menghapus siswa ini? Data tidak bisa dikembalikan.')) return;

        try {
            const { error } = await supabase.rpc('delete_user', {
                target_user_id: userId
            });

            if (error) throw error;
            alert('✅ Siswa berhasil dihapus!');
            fetchUsers();
        } catch (err) {
            alert('❌ Gagal menghapus: ' + err.message);
        }
    };

    // --- Bulk Delete Logic ---
    const [selectedStudentIds, setSelectedStudentIds] = useState([]);

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            const allIds = getFilteredUsers().map(u => u.id);
            setSelectedStudentIds(allIds);
        } else {
            setSelectedStudentIds([]);
        }
    };

    const handleSelectStudent = (id) => {
        setSelectedStudentIds(prev => {
            if (prev.includes(id)) {
                return prev.filter(sId => sId !== id);
            } else {
                return [...prev, id];
            }
        });
    };

    const handleBulkDelete = async () => {
        if (selectedStudentIds.length === 0) return;
        if (!confirm(`⚠️ Apakah anda yakin ingin menghapus ${selectedStudentIds.length} siswa yang dipilih? Data tidak bisa dikembalikan.`)) return;

        setLoading(true);
        let successCount = 0;
        let failCount = 0;

        // We have to delete one by one because we are using an RPC function for safe deletion
        for (const id of selectedStudentIds) {
            try {
                const { error } = await supabase.rpc('delete_user', {
                    target_user_id: id
                });
                if (error) throw error;
                successCount++;
            } catch (err) {
                console.error(`Failed to delete user ${id}:`, err);
                failCount++;
            }
        }

        alert(`✅ Proses Selesai!\nBerhasil dihapus: ${successCount}\nGagal: ${failCount}`);
        setSelectedStudentIds([]);
        fetchUsers();
        setLoading(false);
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setImporting(true);
        setImportProgress('Reading file...');

        const reader = new FileReader();
        reader.onload = async (evt) => {
            try {
                const arrayBuffer = evt.target.result;
                const wb = XLSX.read(arrayBuffer, { type: 'array' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws);

                if (data.length === 0) {
                    alert('❌ File Excel kosong atau format salah.');
                    setImporting(false);
                    return;
                }

                setImportProgress(`Found ${data.length} students. Starting import...`);

                if (!supabaseUrl || !supabaseKey) {
                    throw new Error('Supabase configuration missing');
                }

                // Create temp client for auth
                const tempClient = createClient(supabaseUrl, supabaseKey, {
                    auth: {
                        persistSession: false,
                        autoRefreshToken: false,
                        detectSessionInUrl: false
                    }
                });

                // Create map of existing users for fast lookup
                const existingUsersMap = new Map();
                usersList.forEach(u => existingUsersMap.set(u.email.toLowerCase(), u));

                let successCount = 0;
                let updateCount = 0;
                let failCount = 0;
                let errors = [];

                for (let i = 0; i < data.length; i++) {
                    const row = data[i];

                    // Helper to find value case-insensitively
                    const getValue = (obj, keyPart) => {
                        const key = Object.keys(obj).find(k => k.trim().toLowerCase().includes(keyPart));
                        return key ? obj[key] : undefined;
                    };

                    const email = (row.Email || row.email || getValue(row, 'email') || '').trim();
                    const password = row.Password || row.password || getValue(row, 'password') || '12345678';
                    const rawClass = row.Kelas || row.kelas || row.Class || row.class || getValue(row, 'kelas') || getValue(row, 'class') || '';
                    const studentClass = String(rawClass).trim();

                    if (!email) {
                        console.warn(`Skipping row ${i + 1}: Missing email`);
                        continue;
                    }

                    setImportProgress(`Processing ${i + 1}/${data.length}: ${email}`);

                    try {
                        // Check if user already exists
                        const existingUser = existingUsersMap.get(email.toLowerCase());

                        if (existingUser) {
                            // Update existing user's class
                            const { error: updateError } = await supabase
                                .from('profiles')
                                .update({ class: studentClass })
                                .eq('id', existingUser.id);

                            if (updateError) throw updateError;
                            updateCount++;
                        } else {
                            // Create new user
                            const { data: signUpData, error } = await tempClient.auth.signUp({
                                email: email,
                                password: String(password),
                                options: {
                                    data: {
                                        role: 'user',
                                        plain_password: String(password),
                                        class: String(studentClass)
                                    }
                                }
                            });

                            if (error) throw error;
                            if (signUpData.user) successCount++;
                        }

                    } catch (err) {
                        console.error(`Failed to process ${email}:`, err);
                        errors.push(`${email}: ${err.message}`);
                        failCount++;
                    }

                    // Small delay to prevent rate limiting
                    await new Promise(resolve => setTimeout(resolve, 200));
                }

                let message = `✅ Import Selesai!\nBaru: ${successCount}\nUpdate: ${updateCount}\nGagal: ${failCount}`;
                if (errors.length > 0) {
                    message += `\n\nError Details (First 5):\n${errors.slice(0, 5).join('\n')}`;
                }
                alert(message);
                fetchUsers();

            } catch (err) {
                console.error('Error parsing Excel:', err);
                alert('❌ Gagal memproses file Excel: ' + err.message);
            } finally {
                setImporting(false);
                setImportProgress('');
                e.target.value = ''; // Reset input
            }
        };
        reader.readAsArrayBuffer(file);
    };

    const downloadTemplate = () => {
        let templateData = [];

        if (selectedGrade === 10) {
            templateData = [
                { Email: 'siswa1_x@example.com', Password: 'password123', Kelas: 'X TAV 1' },
                { Email: 'siswa2_x@example.com', Password: 'password456', Kelas: 'X TAV 2' }
            ];
        } else if (selectedGrade === 11) {
            templateData = [
                { Email: 'siswa1_xi@example.com', Password: 'password123', Kelas: 'XI TAV 1' },
                { Email: 'siswa2_xi@example.com', Password: 'password456', Kelas: 'XI TAV 2' }
            ];
        } else if (selectedGrade === 12) {
            templateData = [
                { Email: 'siswa1_xii@example.com', Password: 'password123', Kelas: 'XII TAV 1' },
                { Email: 'siswa2_xii@example.com', Password: 'password456', Kelas: 'XII TAV 2' }
            ];
        } else {
            // Fallback generic
            templateData = [
                { Email: 'siswa1@example.com', Password: 'password123', Kelas: 'X TAV 1' },
                { Email: 'siswa2@example.com', Password: 'password456', Kelas: 'XI TAV 2' }
            ];
        }

        const ws = XLSX.utils.json_to_sheet(templateData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Template");
        XLSX.writeFile(wb, `Template_Siswa_Kelas_${selectedGrade || 'All'}.xlsx`);
    };

    // --- Render Views ---

    const renderGradesView = () => (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[10, 11, 12].map((grade) => {
                // Count students in this grade
                const gradeStr = grade.toString();
                const romanGrade = gradeStr === '10' ? 'X' : gradeStr === '11' ? 'XI' : 'XII';
                const count = usersList.filter(u => {
                    const c = (u.class || '').toUpperCase();
                    return c.startsWith(gradeStr) || c.startsWith(romanGrade);
                }).length;

                return (
                    <button
                        key={grade}
                        onClick={() => handleGradeClick(grade)}
                        className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800 transition-all group text-left"
                    >
                        <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <Users size={32} />
                        </div>
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Kelas {grade}</h3>
                        <p className="text-gray-500 dark:text-gray-400">
                            {count} Siswa Terdaftar
                        </p>
                    </button>
                );
            })}
        </div>
    );

    const renderStudentsView = () => {
        const filteredUsers = getFilteredUsers();
        const allSelected = filteredUsers.length > 0 && selectedStudentIds.length === filteredUsers.length;

        return (
            <div className="space-y-6">
                <div className="flex justify-between items-center bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Daftar Siswa Kelas {selectedGrade}</h2>
                        <p className="text-sm text-gray-500">Kelola akun siswa untuk kelas ini</p>
                    </div>
                    <div className="flex gap-2">
                        <div className="relative">
                            <input
                                type="file"
                                accept=".xlsx, .xls"
                                onChange={handleFileUpload}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                disabled={importing}
                            />
                            <Button disabled={importing} variant="secondary" className="flex items-center gap-2">
                                {importing ? <RefreshCw className="animate-spin" size={18} /> : <FileText size={18} />}
                                {importing ? 'Importing...' : 'Import Excel'}
                            </Button>
                        </div>
                        <Button onClick={downloadTemplate} variant="outline" className="flex items-center gap-2" title="Download Template Excel">
                            <FileText size={18} /> Template
                        </Button>
                        <Button onClick={openAddModal} className="flex items-center gap-2">
                            <Plus size={18} /> Tambah Siswa
                        </Button>
                    </div>
                </div>

                {importProgress && (
                    <div className="text-xs text-indigo-600 font-medium animate-pulse px-4">
                        {importProgress}
                    </div>
                )}

                {selectedStudentIds.length > 0 && (
                    <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex justify-between items-center border border-red-100 dark:border-red-800">
                        <span className="text-red-700 dark:text-red-300 font-medium">
                            {selectedStudentIds.length} Siswa Dipilih
                        </span>
                        <Button
                            onClick={handleBulkDelete}
                            className="bg-red-600 hover:bg-red-700 text-white border-none"
                        >
                            <Trash2 size={16} className="mr-2" />
                            Hapus Terpilih
                        </Button>
                    </div>
                )}

                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden border border-gray-100 dark:border-gray-700">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400 text-sm">
                                <tr>
                                    <th className="p-4 w-10">
                                        <input
                                            type="checkbox"
                                            checked={allSelected}
                                            onChange={handleSelectAll}
                                            className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                        />
                                    </th>
                                    <th className="p-4">Email</th>
                                    <th className="p-4">Kelas</th>
                                    <th className="p-4">Password</th>
                                    <th className="p-4">Terdaftar</th>
                                    <th className="p-4">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                {filteredUsers.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="p-8 text-center text-gray-500">Belum ada siswa terdaftar di kelas ini.</td>
                                    </tr>
                                ) : (
                                    filteredUsers.map((u) => (
                                        <tr key={u.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/30 ${selectedStudentIds.includes(u.id) ? 'bg-indigo-50 dark:bg-indigo-900/10' : ''}`}>
                                            <td className="p-4">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedStudentIds.includes(u.id)}
                                                    onChange={() => handleSelectStudent(u.id)}
                                                    className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                                />
                                            </td>
                                            <td className="p-4 font-medium text-gray-900 dark:text-white">
                                                {u.email}
                                            </td>
                                            <td className="p-4 text-gray-600 dark:text-gray-400">
                                                {u.class || '-'}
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
                                            <td className="p-4 text-sm text-gray-500">
                                                {new Date(u.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="p-4 flex gap-2">
                                                <button
                                                    onClick={() => openEditModal(u)}
                                                    className="p-2 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 bg-gray-100 dark:bg-gray-700 rounded-lg transition-colors"
                                                    title="Edit Siswa"
                                                >
                                                    <Edit size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteUser(u.id)}
                                                    className="p-2 text-gray-500 hover:text-red-600 dark:hover:text-red-400 bg-gray-100 dark:bg-gray-700 rounded-lg transition-colors"
                                                    title="Hapus Siswa"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Header & Breadcrumbs */}
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-1 px-1">
                <span className={view === 'grades' ? 'text-indigo-600 font-bold' : ''}>Kelola Siswa</span>
                {view !== 'grades' && <ChevronRight size={16} />}
                {view !== 'grades' && (
                    <span className="text-indigo-600 font-bold">Kelas {selectedGrade}</span>
                )}
            </div>

            {view !== 'grades' && (
                <div className="flex items-center gap-2 mb-4">
                    <button onClick={handleBack} className="hover:bg-gray-100 dark:hover:bg-gray-700 p-2 rounded-lg transition-colors">
                        <ArrowLeft size={20} className="text-gray-600 dark:text-gray-300" />
                    </button>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Kembali ke Pilihan Kelas</h2>
                </div>
            )}

            {view === 'grades' && renderGradesView()}
            {view === 'students' && renderStudentsView()}

            {/* Add/Edit User Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                                {modalMode === 'add' ? 'Tambah Siswa Baru' : 'Edit Data Siswa'}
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
                                    disabled={modalMode === 'edit'}
                                    className={modalMode === 'edit' ? 'opacity-50 cursor-not-allowed' : ''}
                                    placeholder="email@siswa.com"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password</label>
                                <Input
                                    type="text"
                                    required
                                    value={formData.password}
                                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                                    placeholder="Masukkan password"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kelas</label>
                                <Input
                                    type="text"
                                    value={formData.class}
                                    onChange={e => setFormData({ ...formData, class: e.target.value })}
                                    placeholder="Contoh: X TAV 1"
                                />
                            </div>

                            <div className="pt-4">
                                <Button type="submit" disabled={modalLoading} className="w-full">
                                    {modalLoading ? 'Menyimpan...' : 'Simpan Siswa'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ManageStudents;
