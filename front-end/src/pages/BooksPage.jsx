import { useState, useEffect, useCallback } from 'react';
import { bookService } from '../services/bookService';
import { useToast }    from '../context/ToastContext';
import { useAuth }    from '../context/AuthContext';
import BookCard        from '../components/books/BookCard';
import IssueBookModal  from '../components/books/IssueBookModal';
import Pagination      from '../components/common/Pagination';
import LoadingSpinner  from '../components/common/LoadingSpinner';
import './BooksPage.css';

const BooksPage = () => {
  const { success, error: toastError } = useToast();
  const { isMember, isGuest } = useAuth();
  const [books,      setBooks]      = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [pagination, setPagination] = useState({ page: 0, totalPages: 0, totalElements: 0, size: 12 });
  const [selectedBook,   setSelectedBook]   = useState(null);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [searchInput,    setSearchInput]    = useState('');
  const [filters, setFilters] = useState({
    search: '', category: '', availability: 'all', sortBy: 'title', sortDir: 'asc',
  });

  const fetchBooks = useCallback(async (page = 0) => {
    setLoading(true);
    try {
      const params = { page, size: pagination.size, search: filters.search || undefined,
                       category: filters.category || undefined, sortBy: filters.sortBy, sortDir: filters.sortDir };
      const res = (filters.search || filters.category)
        ? await bookService.searchBooks(params)
        : await bookService.getAllBooks(params);
      const data = res.data.data;
      setBooks(data.content);
      setPagination(p => ({ ...p, page: data.page, totalPages: data.totalPages, totalElements: data.totalElements }));
    } catch { toastError('Failed to load books. Please try again.'); }
    finally  { setLoading(false); }
  }, [filters, pagination.size]);

  useEffect(() => { fetchBooks(0); }, [filters]);
  useEffect(() => { bookService.getCategories().then(r => setCategories(r.data.data || [])); }, []);
  useEffect(() => {
    const t = setTimeout(() => setFilters(f => ({ ...f, search: searchInput })), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleIssueSuccess = () => {
    success(`"${selectedBook?.title}" issued successfully! Check My Issues to track it.`);
    fetchBooks(pagination.page);
  };

  const filtered = filters.availability === 'available'   ? books.filter(b =>  b.available)
                 : filters.availability === 'unavailable'  ? books.filter(b => !b.available)
                 : books;

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>Book Catalog</h1>
        <p>{pagination.totalElements} books in the library</p>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input className="form-input search-input" type="text"
            placeholder="Search by title, author, or ISBN…"
            value={searchInput} onChange={e => setSearchInput(e.target.value)} />
          {searchInput && (
            <button className="search-clear"
              onClick={() => { setSearchInput(''); setFilters(f => ({ ...f, search: '' })); }}>✕</button>
          )}
        </div>

        <select className="form-input form-select filter-select"
          value={filters.category} onChange={e => setFilters(f => ({ ...f, category: e.target.value }))}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <select className="form-input form-select filter-select"
          value={filters.availability} onChange={e => setFilters(f => ({ ...f, availability: e.target.value }))}>
          <option value="all">All Books</option>
          <option value="available">Available Only</option>
          <option value="unavailable">Unavailable</option>
        </select>

        <select className="form-input form-select filter-select"
          value={`${filters.sortBy}-${filters.sortDir}`}
          onChange={e => { const [s, d] = e.target.value.split('-'); setFilters(f => ({ ...f, sortBy: s, sortDir: d })); }}>
          <option value="title-asc">Title A–Z</option>
          <option value="title-desc">Title Z–A</option>
          <option value="author-asc">Author A–Z</option>
          <option value="createdAt-desc">Newest First</option>
          <option value="createdAt-asc">Oldest First</option>
        </select>
      </div>

      {/* Active filter chips */}
      {(filters.search || filters.category) && (
        <div className="active-filters">
          {filters.search && (
            <span className="filter-tag">Search: "{filters.search}"
              <button onClick={() => { setSearchInput(''); setFilters(f => ({ ...f, search: '' })); }}>✕</button>
            </span>
          )}
          {filters.category && (
            <span className="filter-tag">{filters.category}
              <button onClick={() => setFilters(f => ({ ...f, category: '' }))}>✕</button>
            </span>
          )}
          <button className="btn btn-ghost btn-sm" onClick={() => {
            setSearchInput('');
            setFilters({ search: '', category: '', availability: 'all', sortBy: 'title', sortDir: 'asc' });
          }}>Clear all</button>
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <LoadingSpinner size="lg" text="Loading books…" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No books found</h3>
          <p>Try adjusting your search or filter criteria.</p>
        </div>
      ) : (
        <>
          <div className="books-grid">
            {filtered.map(book => (
              <BookCard key={book.id} book={book}
                isGuest={isGuest()}
                onIssue={b => { if (isMember()) { setSelectedBook(b); setShowIssueModal(true); } }} />
            ))}
          </div>
          <Pagination page={pagination.page} totalPages={pagination.totalPages}
            totalElements={pagination.totalElements} size={pagination.size}
            onPageChange={fetchBooks} />
        </>
      )}

      <IssueBookModal book={selectedBook} isOpen={showIssueModal}
        onClose={() => setShowIssueModal(false)} onSuccess={handleIssueSuccess} />
    </div>
  );
};

export default BooksPage;
