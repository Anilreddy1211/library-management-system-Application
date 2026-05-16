import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService }   from '../services/adminService';
import { paymentService } from '../services/paymentService';
import { useToast }        from '../context/ToastContext';
import StatCard            from '../components/dashboard/StatCard';
import LoadingSpinner      from '../components/common/LoadingSpinner';
import './AdminDashboardPage.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const AdminDashboardPage = () => {
  const { error: toastError, success } = useToast();
  const [data,       setData]       = useState(null);
  const [stats,      setStats]      = useState(null);  // payment stats
  const [loading,    setLoading]    = useState(true);
  const [exporting,  setExporting]  = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [dashRes, payRes] = await Promise.all([
        adminService.getDashboard(),
        paymentService.getPaymentStats(),
      ]);
      setData(dashRes.data.data);
      setStats(payRes.data.data);
    } catch {
      toastError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const fmt = (d) => d
    ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';

  const badge = (issue) => {
    if (issue.overdue || issue.status === 'OVERDUE') return <span className="badge badge-overdue">Overdue</span>;
    if (issue.status === 'RETURNED')                 return <span className="badge badge-returned">Returned</span>;
    if (issue.status === 'LOST')                     return <span className="badge badge-lost">Lost</span>;
    return <span className="badge badge-issued">Issued</span>;
  };

  const handleExport = async (type, label) => {
    setExporting(type);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/reports/${type}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `${type}_${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      success(`${label} exported successfully!`);
    } catch {
      toastError('Export failed. Please try again.');
    } finally {
      setExporting('');
    }
  };

  if (loading) return <LoadingSpinner fullPage text="Loading admin dashboard…" />;

  return (
    <div className="page-container fade-in">
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1>Admin Dashboard</h1>
          <p>Library overview, activity feed, and reports</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-outline btn-sm" onClick={load}>🔄 Refresh</button>
          <Link to="/admin/books" className="btn btn-outline btn-sm">📖 Books</Link>
          <Link to="/admin/transactions" className="btn btn-primary btn-sm">🔄 Transactions</Link>
        </div>
      </div>

      {/* Library Stats */}
      <div style={{ fontSize: '0.78rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--clr-text-3)', marginBottom: 10 }}>
        Library Overview
      </div>
      <div className="stats-grid" style={{ marginBottom: 12 }}>
        <StatCard icon="📚" label="Total Books"    value={data?.totalBooks}    color="primary" />
        <StatCard icon="✅" label="Available"       value={data?.availableBooks} color="success" />
        <StatCard icon="👥" label="Active Users"    value={data?.totalUsers}    color="accent" />
        <StatCard icon="📤" label="Issued"          value={data?.issuedBooks}   color="primary" />
        <StatCard icon="⚠️" label="Overdue"         value={data?.overdueBooks}  color="danger" />
      </div>

      {/* Payment Stats */}
      {stats && (
        <>
          <div style={{ fontSize: '0.78rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--clr-text-3)', margin: '20px 0 10px' }}>
            Revenue & Payments
          </div>
          <div className="stats-grid" style={{ marginBottom: 28 }}>
            <StatCard icon="💰" label="Total Revenue"     value={`₹${(stats.totalRevenue || 0).toFixed(0)}`} color="success" />
            <StatCard icon="✅" label="Paid"               value={stats.successfulPayments} color="success" />
            <StatCard icon="⏳" label="Pending"            value={stats.pendingPayments}    color="warning" />
            <StatCard icon="📊" label="Total Transactions" value={stats.totalPayments}      color="primary" />
          </div>
        </>
      )}

      <div className="admin-grid">
        {/* Overdue section */}
        {data?.overdueList?.length > 0 && (
          <div className="card admin-overdue-section">
            <div className="section-header">
              <h2 style={{ color: 'var(--clr-danger)' }}>
                ⚠️ Overdue Books
                <span style={{ marginLeft: 8, background: 'var(--clr-danger)', color: '#fff', borderRadius: '100px', padding: '2px 9px', fontSize: '0.78rem', fontWeight: 700 }}>
                  {data.overdueList.length}
                </span>
              </h2>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => handleExport('overdue', 'Overdue Report')} disabled={exporting === 'overdue'}>
                  {exporting === 'overdue' ? <LoadingSpinner size="sm" /> : '⬇️ CSV'}
                </button>
                <Link to="/admin/transactions?status=OVERDUE" className="btn btn-ghost btn-sm">View all →</Link>
              </div>
            </div>
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>Book</th><th>Borrower</th><th>Due Date</th><th>Days Late</th><th>Fine</th></tr>
                </thead>
                <tbody>
                  {data.overdueList.slice(0, 6).map(issue => (
                    <tr key={issue.id}>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{issue.bookTitle}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-3)' }}>{issue.bookAuthor}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500, fontSize: '0.875rem' }}>{issue.userName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-3)' }}>{issue.userEmail}</div>
                      </td>
                      <td style={{ color: 'var(--clr-danger)', fontWeight: 600, fontSize: '0.875rem' }}>{fmt(issue.dueDate)}</td>
                      <td><span className="badge badge-overdue">{issue.daysOverdue}d</span></td>
                      <td style={{ color: 'var(--clr-danger)', fontWeight: 700 }}>₹{(issue.daysOverdue || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Recent activity */}
        <div className="card admin-activity-section">
          <div className="section-header">
            <h2>Recent Activity</h2>
            <Link to="/admin/transactions" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          {!data?.recentActivity?.length ? (
            <div className="empty-state" style={{ padding: '32px 0' }}>
              <div className="empty-icon" style={{ fontSize: '2rem' }}>📋</div>
              <h3>No activity yet</h3>
            </div>
          ) : (
            <div className="activity-list">
              {data.recentActivity.slice(0, 8).map(issue => (
                <div key={issue.id} className="activity-item">
                  <div className="activity-icon">
                    {issue.status === 'RETURNED' ? '↩' : issue.status === 'LOST' ? '❌' : '📤'}
                  </div>
                  <div className="activity-details">
                    <div className="activity-text">
                      <strong>{issue.userName}</strong>
                      {issue.status === 'RETURNED' ? ' returned '
                        : issue.status === 'LOST' ? ' reported lost '
                        : ' issued '}
                      <strong>"{issue.bookTitle}"</strong>
                    </div>
                    <div className="activity-time">
                      {issue.status === 'RETURNED'
                        ? `Returned ${fmt(issue.returnDate)}`
                        : `Issued ${fmt(issue.issueDate)} · Due ${fmt(issue.dueDate)}`}
                    </div>
                  </div>
                  {badge(issue)}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h2 className="section-title-sm">Quick Actions</h2>
          <div className="quick-links-grid">
            {[
              { to: '/admin/books',        icon: '➕', label: 'Add New Book',       desc: 'Expand the catalog'        },
              { to: '/admin/users',        icon: '👥', label: 'Manage Users',        desc: 'Roles & accounts'         },
              { to: '/admin/transactions', icon: '🔄', label: 'Transactions',        desc: 'Issue & return records'   },
              { to: '/admin/payments',     icon: '💰', label: 'Payments',            desc: 'Fine collection & waivers'},
            ].map(link => (
              <Link key={link.to} to={link.to} className="quick-link-card">
                <span className="quick-link-icon">{link.icon}</span>
                <div>
                  <div className="quick-link-label">{link.label}</div>
                  <div className="quick-link-desc">{link.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Reports Export */}
        <div className="card">
          <h2 className="section-title-sm">Export Reports</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { type: 'transactions', label: '📋 All Transactions',   desc: 'Complete issue/return history' },
              { type: 'overdue',      label: '⚠️ Overdue Books',       desc: 'Currently overdue records'    },
              { type: 'payments',     label: '💰 Payment Records',     desc: 'All fine payments & waivers'  },
            ].map(r => (
              <div key={r.type} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--clr-bg)', borderRadius: 'var(--radius-sm)' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.label}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--clr-text-3)' }}>{r.desc}</div>
                </div>
                <button
                  className="btn btn-sm btn-outline"
                  onClick={() => handleExport(r.type, r.label)}
                  disabled={!!exporting}
                >
                  {exporting === r.type ? <LoadingSpinner size="sm" /> : '⬇️ CSV'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Library Health */}
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <h2 className="section-title-sm">Library Health Metrics</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {[
              {
                label: 'Book Availability',
                value: data?.totalBooks > 0 ? Math.round((data.availableBooks / data.totalBooks) * 100) : 0,
                color: 'var(--clr-success)', desc: `${data?.availableBooks} of ${data?.totalBooks} books free`,
              },
              {
                label: 'In Circulation',
                value: data?.totalBooks > 0 ? Math.round((data.issuedBooks / data.totalBooks) * 100) : 0,
                color: 'var(--clr-primary)', desc: `${data?.issuedBooks} books currently out`,
              },
              {
                label: 'Overdue Rate',
                value: data?.issuedBooks > 0 ? Math.round((data.overdueBooks / data.issuedBooks) * 100) : 0,
                color: 'var(--clr-danger)', desc: `${data?.overdueBooks} books overdue`,
              },
            ].map(m => (
              <div key={m.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--clr-text-2)', fontWeight: 500 }}>{m.label}</span>
                  <span style={{ fontWeight: 700, color: m.color }}>{m.value}%</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--clr-border)', overflow: 'hidden', marginBottom: 4 }}>
                  <div style={{ height: '100%', borderRadius: 4, width: `${Math.min(100, m.value)}%`, background: m.color, transition: 'width 0.6s ease' }} />
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-3)' }}>{m.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
