import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Prevents authenticated users from accessing guest-only auth pages (/login, /register, /forgot-password)
 * via browser Back navigation or direct URL until they manually log out.
 */
export default function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();

  if (user) {
    const destination = ['Admin', 'Super Admin'].includes(user.role)
      ? '/admin'
      : '/dashboard';
    return <Navigate to={destination} replace />;
  }

  if (loading) {
    return null;
  }

  return children;
}
