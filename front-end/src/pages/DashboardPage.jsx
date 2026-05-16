import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { issueService } from '../services/issueService';
import { bookService } from '../services/bookService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatCard from '../components/dashboard/StatCard';
import './DashboardPage.css';

const DashboardPage = () => {
  const { user, isMember, isGuest } = useAuth();
  const [myIssues, setMyIssues] = useState([]);
  const [recentBooks, setRecentBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, active: 0, returned: 0, overdue: 0 });

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Guests only get books; full members also get their issues
        if (isMember()) {
          const [issuesRes, booksRes] = await Promise.all([
            issueService.getMyIssues({ page: 0, size: 20 }),
            bookService.getAllBooks({ page: 0, size: 6, sortBy: 'createdAt', sortDir: 'desc' }),
          ]);
          const issues = issuesRes.data.data.content;
          setMyIssues(issues.slice(0, 5));
          setRecentBooks(booksRes.data.data.content);
          setStats({
            total:    issues.length,
            active:   issues.filter(i => i.status === 'ISSUED').length,
            returned: issues.filter(i => i.status === 'RETURNED').length,
            overdue:  issues.filter(i => i.overdue).length,
          });
        } else {
          // Guest: fetch only recent books
          const booksRes = await bookService.getAllBooks({ page: 0, size: 6, sortBy: 'createdAt', sortDir: 'desc' });
          setRecentBooks(booksRes.data.data.content);
        }
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const getStatusBadge = (issue) => {
    if (issue.overdue) return <span className="badge badge-overdue">Overdue</span>;
    if (issue.status === 'RETURNED') return <span className="badge badge-returned">Returned</span>;
    return <span className="badge badge-issued">Issued</span>;
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '—';

  if (loading) return <LoadingSpinner fullPage text="Loading dashboard…" />;

  return (
    <div className="page-container fade-in">
      {/* Header */}
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-greeting">
            Hello, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p style={{ color: 'var(--clr-text-2)', marginTop: 4 }}>
            Welcome to your library dashboard
          </p>
        </div>
        {isMember()
          ? <Link to="/books" className="btn btn-primary btn-lg">🔍 Browse Books</Link>
          : <Link to="/login" className="btn btn-accent btn-lg">🚀 Sign Up to Borrow</Link>
        }
      </div>

      {/* Stats */}
      {isMember() && (
        <div className="stats-grid">
          <StatCard icon="📚" label="Total Borrows"    value={stats.total}    color="primary" />
          <StatCard icon="📖" label="Currently Issued"  value={stats.active}   color="accent" />
          <StatCard icon="✅" label="Returned"          value={stats.returned} color="success" />
          <StatCard icon="⚠️" label="Overdue"           value={stats.overdue}  color="danger" />
        </div>
      )}
      {isGuest() && (
        <div className="guest-dashboard-banner">
          <span className="guest-dash-icon">👁️</span>
          <div>
            <div className="guest-dash-title">You're browsing as a guest</div>
            <div className="guest-dash-sub">Create a free account to borrow books, track issues, and pay fines online.</div>
          </div>
          <Link to="/login" className="btn btn-primary btn-sm">Create Account</Link>
        </div>
      )}

      <div className="dashboard-grid">
        {/* Recent Issues - members only */}
        {isMember() && <div className="card dashboard-section">
          <div className="section-header">
            <h2>My Recent Issues</h2>
            <Link to="/my-issues" className="btn btn-ghost btn-sm">View all →</Link>
          </div>

          {myIssues.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No issues yet</h3>
              <p>Browse our collection and issue a book to get started.</p>
              <Link to="/books" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
                Browse Books
              </Link>
            </div>
          ) : (
            <div className="issue-list">
              {myIssues.map(issue => (
                <div key={issue.id} className="issue-item">
                  <div className="issue-book-icon">📖</div>
                  <div className="issue-details">
                    <div className="issue-title">{issue.bookTitle}</div>
                    <div className="issue-meta">
                      <span>by {issue.bookAuthor}</span>
                      <span className="meta-sep">·</span>
                      <span>Due: {formatDate(issue.dueDate)}</span>
                      {issue.overdue && (
                        <span className="overdue-days">
                          ({issue.daysOverdue}d overdue)
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="issue-status">{getStatusBadge(issue)}</div>
                </div>
              ))}
            </div>
          )}
        </div>}

        {/* Overdue Warning - members only */}
        {isMember() && stats.overdue > 0 && (
          <div className="card overdue-warning">
            <div className="overdue-warning-icon">⚠️</div>
            <div>
              <h3>Overdue Books</h3>
              <p>You have <strong>{stats.overdue}</strong> overdue {stats.overdue === 1 ? 'book' : 'books'}. 
                 A fine of ₹1 per day applies. Please return them soon to avoid higher charges.
              </p>
              <Link to="/my-issues?status=OVERDUE" className="btn btn-danger btn-sm" style={{ marginTop: 12 }}>
                View Overdue Books
              </Link>
            </div>
          </div>
        )}

        {/* Recently Added Books */}
        <div className="card dashboard-section" style={{ gridColumn: '1 / -1' }}>
          <div className="section-header">
            <h2>Recently Added Books</h2>
            <Link to="/books" className="btn btn-ghost btn-sm">Browse all →</Link>
          </div>
          <div className="recent-books-grid">
            {recentBooks.map(book => (
              <Link key={book.id} to={`/books/${book.id}`} className="recent-book-card">
                <div className="recent-book-cover" style={{
                  background: `linear-gradient(135deg, var(--clr-primary) 0%, #0D3D4A 100%)`
                }}>
                  {book.coverImageUrl
                    ? <img src={book.coverImageUrl} alt={book.title} />
                    : <span className="recent-cover-initial">{book.title?.[0]}</span>
                  }
                </div>
                <div className="recent-book-info">
                  <div className="recent-book-title">{book.title}</div>
                  <div className="recent-book-author">{book.author}</div>
                  <span className={`badge badge-${book.available ? 'available' : 'unavailable'}`}>
                    {book.available ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
