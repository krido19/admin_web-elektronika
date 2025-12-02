import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import ThemeToggle from '../components/ThemeToggle';

const DashboardUser = () => {
    const { user, logout } = useAuth();

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6 transition-colors duration-300">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">User Dashboard</h1>
                <div className="flex gap-2">
                    <ThemeToggle />
                    <Button variant="secondary" onClick={logout}>Logout</Button>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Welcome, {user?.email}</h2>
                <p className="text-gray-600 dark:text-gray-400">
                    You have successfully accessed the VIP area.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-indigo-600 rounded-2xl p-6 text-white shadow-lg shadow-indigo-500/30">
                    <h3 className="text-lg font-bold mb-2">My Bank</h3>
                    <p className="opacity-90">Balance: Rp 0</p>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Status</h3>
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">Active VIP</span>
                </div>
            </div>
        </div>
    );
};

export default DashboardUser;
