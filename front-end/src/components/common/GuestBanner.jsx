import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './GuestBanner.css';

/**
 * GuestBanner — a persistent top-of-page banner shown to GUEST users.
 * Encourages them to sign up for full access.
 */
const GuestBanner = () => {
  const { isGuest } = useAuth();
  if (!isGuest()) return null;

  return (
    <div className="guest-banner">
      <span className="guest-banner-icon">👁️</span>
      <span className="guest-banner-text">
        You're browsing as a <strong>Guest</strong> — read-only access.
        <span className="guest-banner-subtext"> Sign up to borrow books and pay fines.</span>
      </span>
      <div className="guest-banner-actions">
        <Link to="/login" className="guest-banner-signin">Sign In</Link>
        <Link to="/login" className="guest-banner-signup">Create Account</Link>
      </div>
    </div>
  );
};

export default GuestBanner;
