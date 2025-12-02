import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import ThemeToggle from '../components/ThemeToggle';
import { User, Shield, ShieldAlert } from 'lucide-react';

const Welcome = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 p-6 transition-colors duration-300">
            <div className="absolute top-4 right-4">
                <ThemeToggle />
            </div>

            <div className="text-center mb-12">
                <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
                    Welcome to VIP Access
                </h1>
                <p className="text-gray-600 dark:text-gray-400 text-lg">
                    Select your role to continue
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-4xl">
                {/* User Card */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all cursor-pointer border border-transparent hover:border-indigo-500 group"
                    onClick={() => navigate('/login')}>
                    <div className="flex flex-col items-center">
                        <div className="p-4 bg-indigo-100 dark:bg-indigo-900/30 rounded-full mb-4 group-hover:scale-110 transition-transform">
                            <User size={40} className="text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">User</h2>
                        <p className="text-gray-500 dark:text-gray-400 text-center text-sm mb-6">
                            Access your dashboard, view VIP content, and manage your profile.
                        </p>
                        <Button className="w-full">Login as User</Button>
                        <button onClick={(e) => { e.stopPropagation(); navigate('/signup'); }} className="mt-3 text-sm text-indigo-600 dark:text-indigo-400 hover:underline">
                            Don't have an account? Sign Up
                        </button>
                    </div>
                </div>

                {/* Admin Card */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all cursor-pointer border border-transparent hover:border-emerald-500 group"
                    onClick={() => navigate('/login')}>
                    <div className="flex flex-col items-center">
                        <div className="p-4 bg-emerald-100 dark:bg-emerald-900/30 rounded-full mb-4 group-hover:scale-110 transition-transform">
                            <Shield size={40} className="text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Admin</h2>
                        <p className="text-gray-500 dark:text-gray-400 text-center text-sm mb-6">
                            Generate access codes, manage VIP prices, and oversee users.
                        </p>
                        <Button variant="outline" className="w-full border-emerald-600 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20">
                            Login as Admin
                        </Button>
                    </div>
                </div>

                {/* Superadmin Card */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all cursor-pointer border border-transparent hover:border-rose-500 group"
                    onClick={() => navigate('/login')}>
                    <div className="flex flex-col items-center">
                        <div className="p-4 bg-rose-100 dark:bg-rose-900/30 rounded-full mb-4 group-hover:scale-110 transition-transform">
                            <ShieldAlert size={40} className="text-rose-600 dark:text-rose-400" />
                        </div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Superadmin</h2>
                        <p className="text-gray-500 dark:text-gray-400 text-center text-sm mb-6">
                            Full system access, including advanced user management and security.
                        </p>
                        <Button variant="outline" className="w-full border-rose-600 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20">
                            Login as Superadmin
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Welcome;
