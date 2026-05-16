import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth }        from '../context/AuthContext';
import { authService }    from '../services/authService';
import { useToast }       from '../context/ToastContext';
import './LoginPage.css';

const LoginPage = () => {
  const { user, login } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate  = useNavigate();
  const location  = useLocation();

  const [tab,      setTab]      = useState('login');
  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [error,    setError]    = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => { if (user) navigate('/dashboard', { replace: true }); }, [user, navigate]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const oauthErr = params.get('error');
    if (oauthErr) setError('Google sign-in failed: ' + decodeURIComponent(oauthErr));
  }, [location]);

  const switchTab = (t) => {
    setTab(t); setError(''); setFieldErrors({});
    setName(''); setEmail(''); setPassword('');
  };

  const validate = () => {
    const errs = {};
    if (tab === 'register' && !name.trim())   errs.name = 'Name is required';
    if (!email.trim())                         errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email))      errs.email = 'Enter a valid email';
    if (!password)                             errs.password = 'Password is required';
    else if (password.length < 6)             errs.password = 'Minimum 6 characters';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = validate();
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }
    setFieldErrors({});
    setLoading(true);
    try {
      const res = tab === 'login'
        ? await authService.login(email.trim(), password)
        : await authService.register(name.trim(), email.trim(), password);
      login(res.data.data.accessToken);
    } catch (err) {
      setError(err?.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = authService.getGoogleAuthUrl();
  };

  const handleGuestLogin = async () => {
    setGuestLoading(true);
    setError('');
    try {
      const res = await authService.guestLogin();
      login(res.data.data.accessToken);
      success('You are browsing as a guest. Sign in to issue books.');
    } catch {
      toastError('Guest login failed. Please try again.');
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-bg">
        <div className="bg-circle bg-circle-1" />
        <div className="bg-circle bg-circle-2" />
        <div className="bg-grid" />
      </div>

      <div className="login-container">
        {/* ── Left branding ── */}
        <div className="login-panel-left">
          <div className="login-brand">
            <span className="login-brand-icon">📚</span>
            <span className="login-brand-name">LibraryMS</span>
          </div>
          <h1 className="login-headline">
            Your Digital<br />
            <span className="login-headline-accent">Library Hub</span>
          </h1>
          <p className="login-subtext">
            Discover, borrow, and manage books effortlessly.
            A modern library experience for readers and admins.
          </p>
          <div className="login-features">
            {[
              { icon: '🔍', text: 'Search thousands of books'      },
              { icon: '📖', text: 'Track your reading history'      },
              { icon: '💳', text: 'Pay overdue fines online'        },
              { icon: '👤', text: 'Admin dashboard & analytics'     },
            ].map((f, i) => (
              <div key={i} className="login-feature-item">
                <span className="feature-icon">{f.icon}</span>
                <span>{f.text}</span>
              </div>
            ))}
          </div>

          {/* Guest CTA on the left for desktop */}
          <div className="left-guest-section">
            <p>Just browsing?</p>
            <button
              className="left-guest-btn"
              onClick={handleGuestLogin}
              disabled={guestLoading}
            >
              {guestLoading ? '⏳ Loading…' : '👁️ Continue as Guest'}
            </button>
            <span className="left-guest-note">Browse books without signing up</span>
          </div>
        </div>

        {/* ── Right auth panel ── */}
        <div className="login-panel-right">
          <div className="login-card">

            {/* Tabs */}
            <div className="auth-tabs">
              <button className={`auth-tab ${tab === 'login'    ? 'active' : ''}`} onClick={() => switchTab('login')}>Sign In</button>
              <button className={`auth-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => switchTab('register')}>Create Account</button>
            </div>

            <div className="login-card-header">
              <h2>{tab === 'login' ? 'Welcome back' : 'Join LibraryMS'}</h2>
              <p>{tab === 'login' ? 'Sign in to your library account' : 'Create a free account to get started'}</p>
            </div>

            {error && (
              <div className="auth-error-banner" role="alert">
                <span>⚠️</span> {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} noValidate className="auth-form">
              {tab === 'register' && (
                <div className="form-group">
                  <label className="form-label" htmlFor="name">Full Name</label>
                  <input id="name" className={`form-input ${fieldErrors.name ? 'input-err' : ''}`}
                    type="text" placeholder="e.g. Arjun Sharma" value={name}
                    onChange={e => { setName(e.target.value); setFieldErrors(p => ({...p, name:''})); }}
                    autoComplete="name" />
                  {fieldErrors.name && <span className="field-err">{fieldErrors.name}</span>}
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="email">Email Address</label>
                <input id="email" className={`form-input ${fieldErrors.email ? 'input-err' : ''}`}
                  type="email" placeholder="you@example.com" value={email}
                  onChange={e => { setEmail(e.target.value); setFieldErrors(p => ({...p, email:''})); }}
                  autoComplete="email" />
                {fieldErrors.email && <span className="field-err">{fieldErrors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="password">Password</label>
                <div className="password-wrapper">
                  <input id="password" className={`form-input ${fieldErrors.password ? 'input-err' : ''}`}
                    type={showPass ? 'text' : 'password'}
                    placeholder={tab === 'register' ? 'At least 6 characters' : 'Your password'}
                    value={password}
                    onChange={e => { setPassword(e.target.value); setFieldErrors(p => ({...p, password:''})); }}
                    autoComplete={tab === 'login' ? 'current-password' : 'new-password'} />
                  <button type="button" className="password-toggle"
                    onClick={() => setShowPass(s => !s)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}>
                    {showPass ? '🙈' : '👁️'}
                  </button>
                </div>
                {fieldErrors.password && <span className="field-err">{fieldErrors.password}</span>}
              </div>

              <button type="submit" className="btn-submit" disabled={loading}>
                {loading
                  ? <span className="btn-loading"><span className="btn-spinner" />{tab === 'login' ? 'Signing in…' : 'Creating account…'}</span>
                  : tab === 'login' ? '→ Sign In' : '→ Create Account'
                }
              </button>
            </form>

            {/* Divider */}
            <div className="auth-divider"><span>or</span></div>

            {/* Google + Guest buttons */}
            <div className="auth-social-row">
              <button className="google-btn" onClick={handleGoogleLogin} type="button">
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Google
              </button>

              <button className="guest-btn" onClick={handleGuestLogin} type="button" disabled={guestLoading}>
                {guestLoading
                  ? <span className="btn-loading"><span className="btn-spinner btn-spinner-dark" />Loading…</span>
                  : <><span>👁️</span> Guest</>
                }
              </button>
            </div>

            {/* Guest info note */}
            <div className="guest-info-note">
              <span className="guest-info-icon">ℹ️</span>
              <span>Guest users can browse books but cannot borrow or pay fines.</span>
            </div>

            {/* Switch tab */}
            <p className="auth-switch">
              {tab === 'login'
                ? <>No account? <button className="auth-switch-btn" onClick={() => switchTab('register')}>Create one</button></>
                : <>Already registered? <button className="auth-switch-btn" onClick={() => switchTab('login')}>Sign in</button></>
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
