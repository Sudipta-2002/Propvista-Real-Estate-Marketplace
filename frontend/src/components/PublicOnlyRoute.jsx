import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const getPostAuthRedirect = (location) => {
  const params = new URLSearchParams(location?.search || '');
  const redirectParam = params.get('redirect');
  const from = redirectParam || location?.state?.from;
  if (from && typeof from === 'string' && from.startsWith('/')) {
    return from;
  }
  return '/';
};

/**
 * Prevents authenticated users from accessing guest-only auth pages (/login, /register, /forgot-password)
 * via browser Back navigation or direct URL until they manually log out.
 */
export default function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (user) {
    return <Navigate to={getPostAuthRedirect(location)} replace />;
  }

  if (loading) {
    return null;
  }

  return children;
}
