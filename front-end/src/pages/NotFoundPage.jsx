import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NotFoundPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--clr-bg)',
      padding: '24px',
      textAlign: 'center',
    }}>
      <div style={{
        fontSize: '6rem',
        lineHeight: 1,
        marginBottom: '24px',
        opacity: 0.5,
        animation: 'pulse 2s ease infinite',
      }}>
        📚
      </div>

      <h1 style={{
        fontFamily: 'var(--font-display)',
        fontSize: 'clamp(3rem, 10vw, 6rem)',
        fontWeight: '700',
        color: 'var(--clr-primary)',
        lineHeight: 1,
        marginBottom: '8px',
      }}>
        404
      </h1>

      <h2 style={{
        fontFamily: 'var(--font-display)',
        fontSize: '1.4rem',
        fontWeight: '600',
        color: 'var(--clr-text)',
        marginBottom: '12px',
      }}>
        Page Not Found
      </h2>

      <p style={{
        color: 'var(--clr-text-2)',
        fontSize: '0.95rem',
        maxWidth: '360px',
        lineHeight: 1.6,
        marginBottom: '32px',
      }}>
        The page you're looking for doesn't exist or has been moved.
        Let's get you back to the library.
      </p>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          className="btn btn-outline"
          onClick={() => navigate(-1)}
        >
          ← Go Back
        </button>
        <button
          className="btn btn-primary"
          onClick={() => navigate(user ? '/dashboard' : '/login')}
        >
          🏠 {user ? 'Back to Dashboard' : 'Go to Login'}
        </button>
      </div>
    </div>
  );
};

export default NotFoundPage;
