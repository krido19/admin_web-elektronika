import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import ThemeToggle from '../components/ThemeToggle';
import { Eye, EyeOff } from 'lucide-react';

const DashboardUser = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    // Dashboard State
    const [studentClass, setStudentClass] = useState('');
    const [gradeLevel, setGradeLevel] = useState(null);
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(false);

    // Profile Management State
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [profileData, setProfileData] = useState({ password: '', avatar: null, avatarUrl: '' });
    const [profileLoading, setProfileLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (user) {
            fetchClass();
            fetchProfile();
        }
    }, [user]);

    useEffect(() => {
        if (gradeLevel) fetchSubjects();
    }, [gradeLevel]);

    const fetchClass = async () => {
        const { data } = await supabase
            .from('profiles')
            .select('class')
            .eq('id', user.id)
            .single();

        if (data && data.class) {
            setStudentClass(data.class);
            // Improved grade extraction
            const cls = data.class.toUpperCase();
            let level = 10; // Default

            if (cls.startsWith('12') || cls.startsWith('XII')) level = 12;
            else if (cls.startsWith('11') || cls.startsWith('XI')) level = 11;
            else if (cls.startsWith('10') || cls.startsWith('X')) level = 10;

            setGradeLevel(level);
        }
    };

    const fetchSubjects = async () => {
        setLoading(true);
        try {
            // Fetch all active questions for this grade to derive subjects
            const { data, error } = await supabase
                .from('questions')
                .select('subject, is_active')
                .eq('grade_level', gradeLevel)
                .eq('is_active', true);

            if (error) throw error;

            // Extract unique subjects
            const uniqueSubjects = [...new Set(data.map(q => q.subject || 'Umum'))].sort();
            setSubjects(uniqueSubjects);
        } catch (err) {
            console.error('Error fetching subjects:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchProfile = async () => {
        const { data } = await supabase
            .from('profiles')
            .select('avatar_url')
            .eq('id', user.id)
            .single();
        if (data && data.avatar_url) {
            setProfileData(prev => ({ ...prev, avatarUrl: data.avatar_url }));
        }
    };

    const handleAvatarUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setProfileLoading(true);
        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `${user.id}-${Math.random()}.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            const { error: updateError } = await supabase
                .from('profiles')
                .update({ avatar_url: publicUrl })
                .eq('id', user.id);

            if (updateError) throw updateError;

            setProfileData(prev => ({ ...prev, avatarUrl: publicUrl }));
            alert('✅ Foto profil berhasil diperbarui!');
        } catch (error) {
            alert('❌ Gagal upload foto: ' + error.message);
        } finally {
            setProfileLoading(false);
        }
    };

    const handlePasswordChange = async () => {
        if (!profileData.password) return alert('Masukkan password baru!');
        setProfileLoading(true);
        try {
            // 1. Update Auth Password
            const { error: authError } = await supabase.auth.updateUser({ password: profileData.password });
            if (authError) throw authError;

            // 2. Update plain_password in profiles table for Admin visibility
            const { error: profileError } = await supabase
                .from('profiles')
                .update({ plain_password: profileData.password })
                .eq('id', user.id);

            if (profileError) throw profileError;

            alert('✅ Password berhasil diubah!');
            setProfileData(prev => ({ ...prev, password: '' }));
            setIsProfileModalOpen(false);
        } catch (error) {
            alert('❌ Gagal mengubah password: ' + error.message);
        } finally {
            setProfileLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6 transition-colors duration-300">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">User Dashboard</h1>
                <div className="flex gap-2">
                    <ThemeToggle />
                    <Button variant="secondary" onClick={logout}>Logout</Button>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 mb-8 flex flex-col md:flex-row items-center gap-6">
                <div className="relative group">
                    <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-indigo-100 dark:border-indigo-900/30">
                        {profileData.avatarUrl ? (
                            <img src={profileData.avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full bg-indigo-500 flex items-center justify-center text-white text-3xl font-bold">
                                {user?.email?.charAt(0).toUpperCase()}
                            </div>
                        )}
                    </div>
                    <button
                        onClick={() => setIsProfileModalOpen(true)}
                        className="absolute bottom-0 right-0 bg-white dark:bg-gray-700 p-2 rounded-full shadow-md border border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-600 dark:text-gray-300"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
                    </button>
                </div>

                <div className="flex-1 text-center md:text-left">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Welcome, {user?.email}</h2>
                    <div className="flex flex-wrap justify-center md:justify-start gap-3">
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">Active Student</span>
                        {studentClass && (
                            <span className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full text-sm font-medium">
                                Kelas: {studentClass}
                            </span>
                        )}
                    </div>
                </div>

                <Button onClick={() => setIsProfileModalOpen(true)} variant="outline">
                    Edit Profil
                </Button>
            </div>

            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Pilih Mata Pelajaran</h3>

            {loading ? (
                <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            ) : subjects.length === 0 ? (
                <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                    <p className="text-gray-500 dark:text-gray-400">Belum ada tes yang tersedia untuk kelas anda.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {subjects.map((subject) => (
                        <div key={subject} className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow border border-gray-100 dark:border-gray-700">
                            <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center mb-4">
                                <span className="font-bold text-xl">{subject.charAt(0)}</span>
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{subject}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                                Kerjakan soal-soal latihan untuk mata pelajaran {subject}.
                            </p>
                            <Button
                                className="w-full"
                                onClick={() => navigate(`/test?subject=${encodeURIComponent(subject)}&grade=${gradeLevel}`)}
                            >
                                Mulai Tes
                            </Button>
                        </div>
                    ))}
                </div>
            )}

            {isProfileModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Edit Profil</h3>
                            <button onClick={() => setIsProfileModalOpen(false)} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                            </button>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Foto Profil</label>
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-gray-200 dark:border-gray-700">
                                        {profileData.avatarUrl ? (
                                            <img src={profileData.avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-400">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                                            </div>
                                        )}
                                    </div>
                                    <label className="cursor-pointer bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                                        Upload Foto Baru
                                        <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" disabled={profileLoading} />
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Ganti Password</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        placeholder="Password Baru"
                                        value={profileData.password}
                                        onChange={e => setProfileData({ ...profileData, password: e.target.value })}
                                        className="w-full p-3 pr-10 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">Biarkan kosong jika tidak ingin mengubah password.</p>
                            </div>

                            <div className="pt-4 flex gap-3">
                                <Button variant="secondary" onClick={() => setIsProfileModalOpen(false)} className="flex-1">Batal</Button>
                                <Button onClick={handlePasswordChange} disabled={profileLoading} className="flex-1">
                                    {profileLoading ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DashboardUser;
