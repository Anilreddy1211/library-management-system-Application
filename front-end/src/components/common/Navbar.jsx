import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout, isAdmin, isGuest, isMember } = useAuth();
  const location  = useLocation();
  const navigate  = useNavigate();
  const [mobileOpen,  setMobileOpen]  = useState(false);
  const [adminOpen,   setAdminOpen]   = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQ,     setSearchQ]     = useState('');
  const searchRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setAdminOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => { logout(); navigate('/login'); };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQ.trim()) { navigate(`/search?q=${encodeURIComponent(searchQ.trim())}`); setSearchQ(''); }
  };

  const isActive = (path) =>
    path === '/dashboard' ? location.pathname === path : location.pathname.startsWith(path);

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="navbar-inner">

        {/* Logo */}
        <Link to="/dashboard" className="navbar-brand">
          <span className="brand-icon">📚</span>
          <span className="brand-text">LibraryMS</span>
          {isGuest() && <span className="guest-pill">GUEST</span>}
        </Link>

        {/* Desktop links */}
        <div className="navbar-links">
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/books" className={`nav-link ${isActive('/books') ? 'active' : ''}`}>
            Books
          </Link>

          {/* Only full members see My Issues */}
          {isMember() && (
            <Link to="/my-issues" className={`nav-link ${isActive('/my-issues') ? 'active' : ''}`}>
              My Issues
            </Link>
          )}

          {/* Guests see a "Sign Up to Borrow" teaser instead */}
          {isGuest() && (
            <Link to="/login" className="nav-link nav-link-teaser">
              🔒 Sign Up to Borrow
            </Link>
          )}

          {/* Admin dropdown */}
          {isAdmin() && (
            <div className="nav-dropdown-wrapper" onMouseLeave={() => setAdminOpen(false)}>
              <button
                className={`nav-link nav-dropdown-trigger ${isActive('/admin') ? 'active' : ''}`}
                onMouseEnter={() => setAdminOpen(true)}
                onClick={() => setAdminOpen(o => !o)}>
                Admin ▾
              </button>
              {adminOpen && (
                <div className="nav-dropdown">
                  {[
                    { to: '/admin',              icon: '📊', label: 'Dashboard'    },
                    { to: '/admin/books',        icon: '📖', label: 'Books'        },
                    { to: '/admin/users',        icon: '👥', label: 'Users'        },
                    { to: '/admin/transactions', icon: '🔄', label: 'Transactions' },
                    { to: '/admin/payments',     icon: '💰', label: 'Payments'     },
                  ].map(item => (
                    <Link key={item.to} to={item.to} className="dropdown-item">
                      {item.icon} {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Search bar (desktop) */}
        <form className="navbar-search" onSubmit={handleSearch}>
          <span className="navbar-search-icon">🔍</span>
          <input ref={searchRef} className="navbar-search-input" type="text"
            value={searchQ} onChange={e => setSearchQ(e.target.value)}
            placeholder="Search books…" />
        </form>

        {/* User avatar */}
        <div className="navbar-user" onMouseLeave={() => setProfileOpen(false)}>
          <button className="user-avatar-wrapper"
            onMouseEnter={() => setProfileOpen(true)}
            onClick={() => setProfileOpen(o => !o)}>
            {user.imageUrl
              ? <img src={user.imageUrl} alt={user.name} className="user-avatar" />
              : <div className="user-avatar-placeholder">{user.name?.[0]?.toUpperCase()}</div>
            }
            <span className="user-name">{isGuest() ? 'Guest' : user.name?.split(' ')[0]}</span>
            <span className="avatar-chevron">▾</span>
          </button>

          {profileOpen && (
            <div className="user-menu">
              <div className="user-menu-header">
                <div className="user-menu-name">{isGuest() ? 'Guest User' : user.name}</div>
                <div className="user-menu-email">
                  {isGuest() ? 'Browsing as guest' : user.email}
                </div>
                <span className={`badge badge-${user.role?.toLowerCase()}`}>{user.role}</span>
              </div>
              <div className="user-menu-divider" />

              {/* Full members get profile + my issues + payment history */}
              {isMember() && <>
                <Link to="/profile"          className="user-menu-item">👤 My Profile</Link>
                <Link to="/my-issues"        className="user-menu-item">📖 My Issues</Link>
                <Link to="/payments/history" className="user-menu-item">💳 Payment History</Link>
              <Link to="/reservations"        className="user-menu-item">🔖 My Reservations</Link>
                <div className="user-menu-divider" />
              </>}

              {/* Guests get a sign-up prompt */}
              {isGuest() && <>
                <Link to="/login" className="user-menu-item" style={{ color: 'var(--clr-primary)', fontWeight: 600 }}>
                  🚀 Create Account
                </Link>
                <Link to="/login" className="user-menu-item">
                  🔑 Sign In
                </Link>
                <div className="user-menu-divider" />
              </>}

              <button className="user-menu-item logout-item" onClick={handleLogout}>
                🚪 {isGuest() ? 'Exit Guest Mode' : 'Sign Out'}
              </button>
            </div>
          )}
        </div>

        {/* Hamburger */}
        <button className={`hamburger ${mobileOpen ? 'open' : ''}`}
          onClick={() => setMobileOpen(o => !o)} aria-label="Toggle menu">
          <span /><span /><span />
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="mobile-menu">
          {/* Mobile search */}
          <form onSubmit={(e) => { handleSearch(e); setMobileOpen(false); }} className="mobile-search-form">
            <span className="search-icon">🔍</span>
            <input className="form-input search-input" type="text"
              value={searchQ} onChange={e => setSearchQ(e.target.value)}
              placeholder="Search books…" />
          </form>

          <Link to="/dashboard" className={`mobile-nav-link ${isActive('/dashboard') ? 'mobile-active' : ''}`}
            onClick={() => setMobileOpen(false)}>Dashboard</Link>
          <Link to="/books" className={`mobile-nav-link ${isActive('/books') ? 'mobile-active' : ''}`}
            onClick={() => setMobileOpen(false)}>Books</Link>

          {isMember() && <>
            <Link to="/my-issues" className="mobile-nav-link" onClick={() => setMobileOpen(false)}>My Issues</Link>
            <Link to="/profile"   className="mobile-nav-link" onClick={() => setMobileOpen(false)}>👤 Profile</Link>
            <Link to="/payments/history" className="mobile-nav-link" onClick={() => setMobileOpen(false)}>💳 Payments</Link>
            <Link to="/reservations"         className="mobile-nav-link" onClick={() => setMobileOpen(false)}>🔖 Reservations</Link>
          </>}

          {isGuest() && <>
            <div className="mobile-nav-divider">Guest Mode</div>
            <Link to="/login" className="mobile-nav-link" style={{ color: 'var(--clr-primary)', fontWeight: 600 }}
              onClick={() => setMobileOpen(false)}>🚀 Create Account</Link>
            <Link to="/login" className="mobile-nav-link" onClick={() => setMobileOpen(false)}>🔑 Sign In</Link>
          </>}

          {isAdmin() && <>
            <div className="mobile-nav-divider">Admin</div>
            {[
              { to: '/admin',              label: '📊 Dashboard'    },
              { to: '/admin/books',        label: '📖 Books'        },
              { to: '/admin/users',        label: '👥 Users'        },
              { to: '/admin/transactions', label: '🔄 Transactions' },
              { to: '/admin/payments',     label: '💰 Payments'     },
            ].map(item => (
              <Link key={item.to} to={item.to} className="mobile-nav-link" onClick={() => setMobileOpen(false)}>
                {item.label}
              </Link>
            ))}
          </>}

          <div className="mobile-nav-divider" />
          <button className="mobile-nav-link mobile-logout" onClick={handleLogout}>
            🚪 {isGuest() ? 'Exit Guest Mode' : 'Sign Out'}
          </button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
