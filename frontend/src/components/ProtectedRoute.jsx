import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, ROLE_DASHBOARD_PATHS } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles, children, allowTempPassword = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-white">
        <p className="text-sm font-medium text-slate-600">Verifying authenticated session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login/student" state={{ from: location }} replace />;
  }

  if (user.mustChangePassword && !allowTempPassword) {
    return <Navigate to="/student/change-password" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_DASHBOARD_PATHS[user.role] || '/'} replace />;
  }

  return children;
}
