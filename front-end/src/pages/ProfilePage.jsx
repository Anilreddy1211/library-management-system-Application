import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import './ProfilePage.css';

const ProfilePage = () => {
  const { user, fetchCurrentUser } = useAuth();

  const [pwForm, setPwForm]       = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError]     = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew]         = useState(false);

  const isGoogleUser = user?.provider === 'GOOGLE' || !user?.provider;

  const handlePwChange = (e) => {
    const { name, value } = e.target;
    setPwForm(f => ({ ...f, [name]: value }));
    setPwError('');
  };

  const handlePwSubmit = async (e) => {
    e.preventDefault();
    setPwError(''); setPwSuccess('');

    if (!pwForm.currentPassword) { setPwError('Current password is required.'); return; }
    if (pwForm.newPassword.length < 6) { setPwError('New password must be at least 6 characters.'); return; }
    if (pwForm.newPassword !== pwForm.confirmPassword) { setPwError('New passwords do not match.'); return; }
    if (pwForm.currentPassword === pwForm.newPassword) { setPwError('New password must be different from current password.'); return; }

    setPwLoading(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwSuccess('Password changed successfully!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setPwSuccess(''), 5000);
    } catch (err) {
      setPwError(err?.response?.data?.message || 'Failed to change password.');
    } finally {
      setPwLoading(false);
    }
  };

  const formatDate = (d) => d
    ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—';

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>My Profile</h1>
        <p>View and manage your account details</p>
      </div>

      <div className="profile-grid">

        {/* ── Account Info Card ── */}
        <div className="card profile-info-card">
          <div className="profile-avatar-section">
            {user?.imageUrl ? (
              <img src={user.imageUrl} alt={user?.name} className="profile-avatar" />
            ) : (
              <div className="profile-avatar-placeholder">
                {user?.name?.[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="profile-name">{user?.name}</h2>
              <span className={`badge badge-${user?.role?.toLowerCase()}`}>
                {user?.role}
              </span>
            </div>
          </div>

          <div className="profile-fields">
            {[
              { label: 'Email Address',  value: user?.email,    icon: '✉️' },
              { label: 'Account Type',   value: user?.provider === 'GOOGLE' ? 'Google Account' : 'Email & Password', icon: '🔐' },
              { label: 'Member Since',   value: formatDate(user?.createdAt), icon: '📅' },
              { label: 'Active Issues',  value: user?.activeIssuesCount ?? 0, icon: '📖' },
            ].map(({ label, value, icon }) => (
              <div key={label} className="profile-field">
                <span className="profile-field-icon">{icon}</span>
                <div>
                  <div className="profile-field-label">{label}</div>
                  <div className="profile-field-value">{value}</div>
                </div>
              </div>
            ))}
          </div>

          <div className={`profile-status-badge ${user?.active ? 'active' : 'inactive'}`}>
            <span className="status-dot" />
            {user?.active ? 'Account Active' : 'Account Inactive'}
          </div>
        </div>

        {/* ── Change Password Card ── */}
        <div className="card profile-password-card">
          <h3 className="card-section-title">Change Password</h3>

          {isGoogleUser ? (
            <div className="alert alert-info">
              <div>
                <strong>Google Account</strong>
                <p style={{ marginTop: 4, fontSize: '0.875rem' }}>
                  Your account uses Google sign-in. To change your password, please visit your
                  <a href="https://myaccount.google.com/security" target="_blank" rel="noreferrer">
                    &nbsp;Google Account Security settings
                  </a>.
                </p>
              </div>
            </div>
          ) : (
            <>
              {pwError   && <div className="alert alert-error"   style={{ marginBottom: 16 }}>⚠️ {pwError}</div>}
              {pwSuccess && <div className="alert alert-success" style={{ marginBottom: 16 }}>✅ {pwSuccess}</div>}

              <form onSubmit={handlePwSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Current password */}
                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="form-input"
                      type={showCurrent ? 'text' : 'password'}
                      name="currentPassword"
                      value={pwForm.currentPassword}
                      onChange={handlePwChange}
                      placeholder="Enter current password"
                      style={{ paddingRight: 42 }}
                    />
                    <button type="button" className="pw-eye" onClick={() => setShowCurrent(s => !s)}>
                      {showCurrent ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>

                {/* New password */}
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="form-input"
                      type={showNew ? 'text' : 'password'}
                      name="newPassword"
                      value={pwForm.newPassword}
                      onChange={handlePwChange}
                      placeholder="At least 6 characters"
                      style={{ paddingRight: 42 }}
                    />
                    <button type="button" className="pw-eye" onClick={() => setShowNew(s => !s)}>
                      {showNew ? '🙈' : '👁️'}
                    </button>
                  </div>
                  {pwForm.newPassword.length > 0 && (
                    <div className="pw-strength">
                      {['Weak', 'Fair', 'Good', 'Strong'][Math.min(3, Math.floor(pwForm.newPassword.length / 4))]}
                      <div className="pw-strength-bar">
                        <div
                          className="pw-strength-fill"
                          style={{
                            width: `${Math.min(100, (pwForm.newPassword.length / 12) * 100)}%`,
                            background: pwForm.newPassword.length < 6 ? 'var(--clr-danger)'
                              : pwForm.newPassword.length < 10 ? 'var(--clr-warning)'
                              : 'var(--clr-success)'
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm password */}
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input
                    className="form-input"
                    type="password"
                    name="confirmPassword"
                    value={pwForm.confirmPassword}
                    onChange={handlePwChange}
                    placeholder="Re-enter new password"
                    style={
                      pwForm.confirmPassword && pwForm.confirmPassword !== pwForm.newPassword
                        ? { borderColor: 'var(--clr-danger)' }
                        : pwForm.confirmPassword && pwForm.confirmPassword === pwForm.newPassword
                          ? { borderColor: 'var(--clr-success)' }
                          : {}
                    }
                  />
                  {pwForm.confirmPassword && pwForm.confirmPassword !== pwForm.newPassword && (
                    <span className="form-error">Passwords do not match</span>
                  )}
                  {pwForm.confirmPassword && pwForm.confirmPassword === pwForm.newPassword && (
                    <span style={{ fontSize: '0.78rem', color: 'var(--clr-success)' }}>✓ Passwords match</span>
                  )}
                </div>

                <button type="submit" className="btn btn-primary" disabled={pwLoading} style={{ marginTop: 4 }}>
                  {pwLoading ? <LoadingSpinner size="sm" text="Updating…" /> : '🔒 Update Password'}
                </button>
              </form>
            </>
          )}
        </div>

      </div>
    </div>
  );
};

export default ProfilePage;
