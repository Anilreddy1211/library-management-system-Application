import { useState, useEffect, useCallback } from 'react';
import { adminService }  from '../services/adminService';
import { useToast }      from '../context/ToastContext';
import Pagination        from '../components/common/Pagination';
import LoadingSpinner    from '../components/common/LoadingSpinner';
import Modal             from '../components/common/Modal';

const AdminUsersPage = () => {
  const { success, error: toastError } = useToast();
  const [users,       setUsers]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [pagination,  setPagination]  = useState({ page: 0, totalPages: 0, totalElements: 0, size: 12 });
  const [searchInput, setSearchInput] = useState('');
  const [search,      setSearch]      = useState('');
  const [confirm,     setConfirm]     = useState(null); // { type: 'role'|'deactivate', user, role? }
  const [processing,  setProcessing]  = useState(false);

  const fetchUsers = useCallback(async (page = 0) => {
    setLoading(true);
    try {
      const res  = await adminService.getAllUsers({ search: search || undefined, page, size: pagination.size });
      const data = res.data.data;
      setUsers(data.content);
      setPagination(p => ({ ...p, page: data.page, totalPages: data.totalPages, totalElements: data.totalElements }));
    } catch {
      toastError('Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [search, pagination.size]);

  useEffect(() => { fetchUsers(0); }, [search]);
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleConfirm = async () => {
    if (!confirm) return;
    setProcessing(true);
    try {
      if (confirm.type === 'role') {
        await adminService.updateUserRole(confirm.user.id, confirm.role);
        success(`${confirm.user.name}'s role changed to ${confirm.role}.`);
      } else {
        await adminService.deactivateUser(confirm.user.id);
        success(`${confirm.user.name}'s account has been deactivated.`);
      }
      setConfirm(null);
      fetchUsers(pagination.page);
    } catch (err) {
      toastError(err?.response?.data?.message || 'Action failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

  const roleColors = { ADMIN: '#4B2BA8', USER: 'var(--clr-primary)' };

  return (
    <div className="page-container fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 28 }}>
        <div className="page-header" style={{ margin: 0 }}>
          <h1>Manage Users</h1>
          <p>{pagination.totalElements} registered users</p>
        </div>
      </div>

      {/* Search */}
      <div className="filter-bar" style={{ marginBottom: 20 }}>
        <div className="search-input-wrapper" style={{ flex: 1, maxWidth: 440 }}>
          <span className="search-icon">🔍</span>
          <input className="form-input search-input" placeholder="Search by name or email…"
            value={searchInput} onChange={e => setSearchInput(e.target.value)} />
          {searchInput && (
            <button className="search-clear" onClick={() => { setSearchInput(''); setSearch(''); }}>✕</button>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <LoadingSpinner size="lg" text="Loading users…" />
        </div>
      ) : users.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <h3>No users found</h3>
          <p>{search ? 'No users match that search.' : 'No users have signed up yet.'}</p>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>User</th>
                  <th>Email</th>
                  <th>Provider</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Active Issues</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, idx) => (
                  <tr key={user.id}>
                    <td style={{ color: 'var(--clr-text-3)', fontSize: '0.78rem' }}>
                      {pagination.page * pagination.size + idx + 1}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {user.imageUrl ? (
                          <img src={user.imageUrl} alt={user.name}
                            style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--clr-primary)', color: '#fff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 600, flexShrink: 0 }}>
                            {user.name?.[0]?.toUpperCase()}
                          </div>
                        )}
                        <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{user.name}</span>
                      </div>
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--clr-text-2)' }}>{user.email}</td>
                    <td>
                      <span style={{ fontSize: '0.78rem', background: 'var(--clr-surface-2)',
                        padding: '2px 8px', borderRadius: 100, color: 'var(--clr-text-2)', fontWeight: 500 }}>
                        {user.provider || 'LOCAL'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${user.role?.toLowerCase()}`}
                        style={{ color: roleColors[user.role] || 'inherit' }}>
                        {user.role}
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem',
                        color: user.active ? 'var(--clr-success)' : 'var(--clr-text-3)', fontWeight: 500 }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%',
                          background: user.active ? 'var(--clr-success)' : 'var(--clr-text-3)', display: 'inline-block',
                          ...(user.active ? { animation: 'pulse 2s infinite' } : {}) }} />
                        {user.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem', textAlign: 'center' }}>
                      {user.activeIssuesCount != null ? (
                        <span style={{ fontWeight: 600, color: user.activeIssuesCount > 0 ? 'var(--clr-primary)' : 'var(--clr-text-3)' }}>
                          {user.activeIssuesCount}
                        </span>
                      ) : '—'}
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--clr-text-3)' }}>{fmt(user.createdAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn btn-sm btn-outline"
                          onClick={() => setConfirm({ type: 'role', user, role: user.role === 'ADMIN' ? 'USER' : 'ADMIN' })}
                          title={user.role === 'ADMIN' ? 'Demote to User' : 'Promote to Admin'}>
                          {user.role === 'ADMIN' ? '👤 Demote' : '⬆️ Promote'}
                        </button>
                        {user.active && (
                          <button className="btn btn-sm btn-danger"
                            onClick={() => setConfirm({ type: 'deactivate', user })}
                            title="Deactivate account">🚫</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={pagination.page} totalPages={pagination.totalPages}
            totalElements={pagination.totalElements} size={pagination.size} onPageChange={fetchUsers} />
        </>
      )}

      {/* Confirmation Modal */}
      <Modal isOpen={!!confirm} onClose={() => setConfirm(null)}
        title={confirm?.type === 'role' ? 'Change User Role' : 'Deactivate User'}>
        {confirm && (
          <>
            <p style={{ color: 'var(--clr-text-2)', lineHeight: 1.65, marginBottom: 20 }}>
              {confirm.type === 'role' ? (
                <>Change <strong>{confirm.user.name}</strong>'s role from <strong>{confirm.user.role}</strong> to <strong>{confirm.role}</strong>?
                  {confirm.role === 'ADMIN' && <span style={{ display: 'block', marginTop: 8, fontSize: '0.85rem', color: 'var(--clr-warning)' }}>
                    ⚡ This user will gain full admin access to the system.
                  </span>}
                </>
              ) : (
                <>Deactivate <strong>{confirm.user.name}</strong>'s account?
                  <span style={{ display: 'block', marginTop: 8, fontSize: '0.85rem', color: 'var(--clr-text-3)' }}>
                    They will no longer be able to sign in. Existing issue records are preserved.
                  </span>
                </>
              )}
            </p>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setConfirm(null)} disabled={processing}>Cancel</button>
              <button className={`btn ${confirm.type === 'deactivate' ? 'btn-danger' : 'btn-primary'}`}
                onClick={handleConfirm} disabled={processing}>
                {processing ? <LoadingSpinner size="sm" text="Processing…" /> : confirm.type === 'role' ? '✅ Confirm' : '🚫 Deactivate'}
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
};

export default AdminUsersPage;
