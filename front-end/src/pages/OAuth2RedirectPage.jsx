import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';

/**
 * OAuth2RedirectPage - handles the redirect from Google after login.
 * Extracts the JWT token from the URL query param and logs the user in.
 */
const OAuth2RedirectPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    const error = params.get('error');

    if (error) {
      console.error('OAuth2 error:', error);
      navigate('/login?error=' + encodeURIComponent(error), { replace: true });
      return;
    }

    if (token) {
      login(token);
      navigate('/dashboard', { replace: true });
    } else {
      navigate('/login?error=no_token', { replace: true });
    }
  }, [location, login, navigate]);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 16,
      background: 'var(--clr-bg)',
    }}>
      <LoadingSpinner size="lg" />
      <p style={{ color: 'var(--clr-text-2)', fontSize: '0.95rem' }}>
        Completing sign-in, please wait…
      </p>
    </div>
  );
};

export default OAuth2RedirectPage;
