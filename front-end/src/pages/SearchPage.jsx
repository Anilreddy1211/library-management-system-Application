import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { bookService }  from '../services/bookService';
import { useAuth }      from '../context/AuthContext';
import IssueBookModal   from '../components/books/IssueBookModal';
import { useToast }     from '../context/ToastContext';
import LoadingSpinner   from '../components/common/LoadingSpinner';
import './SearchPage.css';

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdmin, isMember, isGuest } = useAuth();
  const { success } = useToast();

  const q = searchParams.get('q') || '';
  const [query,       setQuery]       = useState(q);
  const [results,     setResults]     = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [searched,    setSearched]    = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [showIssue,   setShowIssue]   = useState(false);

  const doSearch = async (searchQ) => {
    if (!searchQ.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await bookService.searchBooks({ search: searchQ, page: 0, size: 20 });
      setResults(res.data.data.content);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (q) { setQuery(q); doSearch(q); }
  }, [q]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchParams({ q: query.trim() });
      doSearch(query.trim());
    }
  };

  return (
    <div className="page-container fade-in">
      <div className="search-page-header">
        <h1>Search the Library</h1>
        <p>Find books by title, author, ISBN, or category</p>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSubmit} className="search-page-form">
        <div className="search-page-input-wrap">
          <span className="search-page-icon">🔍</span>
          <input
            className="search-page-input"
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="e.g. Clean Code, Robert Martin, 978-…"
            autoFocus
          />
          {query && (
            <button type="button" className="search-page-clear"
              onClick={() => { setQuery(''); setResults([]); setSearched(false); setSearchParams({}); }}>
              ✕
            </button>
          )}
        </div>
        <button type="submit" className="btn btn-primary btn-lg" disabled={!query.trim() || loading}>
          Search
        </button>
      </form>

      {/* Results */}
      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
          <LoadingSpinner size="lg" text={`Searching for "${query}"…`} />
        </div>
      )}

      {!loading && searched && (
        <div className="search-results-header">
          <span>
            {results.length > 0
              ? `${results.length} result${results.length !== 1 ? 's' : ''} for "${q}"`
              : `No results for "${q}"`}
          </span>
          {results.length > 0 && (
            <Link to={`/books?search=${encodeURIComponent(q)}`} className="btn btn-ghost btn-sm">
              View in catalog →
            </Link>
          )}
        </div>
      )}

      {!loading && searched && results.length === 0 && (
        <div className="empty-state" style={{ marginTop: 16 }}>
          <div className="empty-icon">📭</div>
          <h3>No books found</h3>
          <p>Try a different keyword, author name, or ISBN number.</p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="search-results-list">
          {results.map(book => (
            <div key={book.id} className="search-result-card card card-hover">
              <Link to={`/books/${book.id}`} className="search-result-link">
                <div className="search-result-cover" style={{
                  background: `linear-gradient(135deg, var(--clr-primary) 0%, #0D3D4A 100%)`
                }}>
                  {book.coverImageUrl
                    ? <img src={book.coverImageUrl} alt={book.title} />
                    : <span className="search-result-initial">{book.title?.[0]}</span>
                  }
                </div>
                <div className="search-result-info">
                  <div className="search-result-category">{book.category}</div>
                  <h3 className="search-result-title">{book.title}</h3>
                  <p className="search-result-author">by {book.author}</p>
                  <p className="search-result-isbn">ISBN: {book.isbn}</p>
                  {book.description && (
                    <p className="search-result-desc">{book.description.slice(0, 120)}{book.description.length > 120 ? '…' : ''}</p>
                  )}
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
                    <span className={`badge badge-${book.available ? 'available' : 'unavailable'}`}>
                      {book.available ? '✓ Available' : '✗ Unavailable'}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--clr-text-3)' }}>
                      {book.availableCopies}/{book.totalCopies} copies
                    </span>
                  </div>
                </div>
              </Link>

              <div className="search-result-actions">
                {isMember() ? (
                  <button
                    className={`btn btn-sm ${book.available ? 'btn-primary' : 'btn-outline'}`}
                    disabled={!book.available}
                    onClick={() => { setSelectedBook(book); setShowIssue(true); }}
                  >
                    {book.available ? '📤 Issue' : '📵 Unavailable'}
                  </button>
                ) : (
                  <Link to="/login"
                    className="btn btn-sm btn-outline"
                    style={{ color: 'var(--clr-accent)', borderColor: 'var(--clr-accent)' }}
                    onClick={(e) => e.stopPropagation()}>
                    🔒 Sign Up to Issue
                  </Link>
                )}
                {isAdmin() && (
                  <Link to="/admin/books" className="btn btn-sm btn-outline">✏️ Manage</Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Suggestions when no search yet */}
      {!searched && (
        <div className="search-suggestions">
          <h3>Popular searches</h3>
          <div className="suggestion-tags">
            {['Clean Code', 'Fiction', 'Algorithms', 'Sapiens', 'Programming', 'Business', 'Science'].map(s => (
              <button key={s} className="suggestion-tag"
                onClick={() => { setQuery(s); setSearchParams({ q: s }); doSearch(s); }}>
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {isMember() && <IssueBookModal book={selectedBook} isOpen={showIssue}
        onClose={() => setShowIssue(false)}
        onSuccess={() => success(`"${selectedBook?.title}" issued successfully!`)} />}
    </div>
  );
};

export default SearchPage;
