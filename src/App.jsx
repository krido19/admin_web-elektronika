
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Login from './pages/Login';
import Signup from './pages/Signup';
import AccessCodeInfo from './pages/AccessCodeInfo';
import DashboardUser from './pages/DashboardUser';
import DashboardAdmin from './pages/DashboardAdmin';
import DashboardSuperadmin from './pages/DashboardSuperadmin';
import SeedUsers from './pages/SeedUsers';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, role, loading, roleLoading } = useAuth();
  const location = useLocation();

  if (loading || roleLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center dark:bg-gray-900 dark:text-white gap-3">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-500"></div>
        <p className="text-sm text-gray-500">Verifying access...</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" />;

  if (allowedRoles && !allowedRoles.includes(role)) {
    // Determine target path
    let target = "/dashboard/user";
    if (role === 'superadmin') target = "/dashboard/superadmin";
    else if (role === 'admin') target = "/dashboard/admin";

    // Prevent infinite loop if we are already at the target
    if (location.pathname === target) {
      return <div className="p-4 text-center text-red-500">Unauthorized Access (Role: {role})</div>;
    }

    return <Navigate to={target} />;
  }

  return children;
};

const DashboardRedirect = () => {
  const { role, loading } = useAuth();

  if (loading) return <div className="min-h-screen flex items-center justify-center dark:bg-gray-900 dark:text-white">Loading...</div>;

  if (role === 'superadmin') return <Navigate to="/dashboard/superadmin" />;
  if (role === 'admin') return <Navigate to="/dashboard/admin" />;
  return <Navigate to="/dashboard/user" />;
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/get-access" element={<AccessCodeInfo />} />
            <Route path="/seed" element={<SeedUsers />} />

            <Route path="/dashboard" element={
              <ProtectedRoute>
                <DashboardRedirect />
              </ProtectedRoute>
            } />

            <Route path="/dashboard/user" element={
              <ProtectedRoute allowedRoles={['user', 'admin', 'superadmin']}>
                <DashboardUser />
              </ProtectedRoute>
            } />

            <Route path="/dashboard/admin" element={
              <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
                <DashboardAdmin />
              </ProtectedRoute>
            } />

            <Route path="/dashboard/superadmin" element={
              <ProtectedRoute allowedRoles={['superadmin']}>
                <DashboardSuperadmin />
              </ProtectedRoute>
            } />
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
