import { useState, useEffect, useCallback } from 'react';
import { bookService }  from '../services/bookService';
import { useToast }     from '../context/ToastContext';
import BookForm         from '../components/books/BookForm';
import Modal            from '../components/common/Modal';
import Pagination       from '../components/common/Pagination';
import LoadingSpinner   from '../components/common/LoadingSpinner';
import './AdminBooksPage.css';

const AdminBooksPage = () => {
  const { success, error: toastError } = useToast();
  const [books,       setBooks]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [pagination,  setPagination]  = useState({ page: 0, totalPages: 0, totalElements: 0, size: 12 });
  const [searchInput, setSearchInput] = useState('');
  const [search,      setSearch]      = useState('');
  const [showModal,   setShowModal]   = useState(false);
  const [editBook,    setEditBook]    = useState(null);
  const [deleting,    setDeleting]    = useState(null);
  const [confirmDel,  setConfirmDel]  = useState(null);

  const fetchBooks = useCallback(async (page = 0) => {
    setLoading(true);
    try {
      const res = search
        ? await bookService.searchBooks({ search, page, size: pagination.size })
        : await bookService.getAllBooks({ page, size: pagination.size, sortBy: 'createdAt', sortDir: 'desc' });
      const data = res.data.data;
      setBooks(data.content);
      setPagination(p => ({ ...p, page: data.page, totalPages: data.totalPages, totalElements: data.totalElements }));
    } catch {
      toastError('Failed to load books.');
    } finally {
      setLoading(false);
    }
  }, [search, pagination.size]);

  useEffect(() => { fetchBooks(0); }, [search]);
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const openAdd  = () => { setEditBook(null); setShowModal(true); };
  const openEdit = (book) => { setEditBook(book); setShowModal(true); };

  const onSaveSuccess = () => {
    setShowModal(false);
    success(editBook ? `"${editBook.title}" updated successfully!` : 'New book added to the catalog!');
    setEditBook(null);
    fetchBooks(pagination.page);
  };

  const handleDelete = async () => {
    if (!confirmDel) return;
    setDeleting(confirmDel.id);
    try {
      await bookService.deleteBook(confirmDel.id);
      success(`"${confirmDel.title}" removed from catalog.`);
      setConfirmDel(null);
      fetchBooks(pagination.page);
    } catch (err) {
      toastError(err?.response?.data?.message || 'Failed to delete book.');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="page-container fade-in">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 28 }}>
        <div className="page-header" style={{ margin: 0 }}>
          <h1>Manage Books</h1>
          <p>{pagination.totalElements} books in the catalog</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>➕ Add New Book</button>
      </div>

      {/* Search */}
      <div className="filter-bar" style={{ marginBottom: 20 }}>
        <div className="search-input-wrapper" style={{ flex: 1, maxWidth: 440 }}>
          <span className="search-icon">🔍</span>
          <input className="form-input search-input" placeholder="Search by title, author, or ISBN…"
            value={searchInput} onChange={e => setSearchInput(e.target.value)} />
          {searchInput && (
            <button className="search-clear" onClick={() => { setSearchInput(''); setSearch(''); }}>✕</button>
          )}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <LoadingSpinner size="lg" text="Loading books…" />
        </div>
      ) : books.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📚</div>
          <h3>No books found</h3>
          <p>{search ? 'Try a different search term.' : 'Start by adding your first book.'}</p>
          {!search && <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={openAdd}>➕ Add Book</button>}
        </div>
      ) : (
        <>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Title &amp; Author</th>
                  <th>ISBN</th>
                  <th>Category</th>
                  <th>Copies</th>
                  <th>Status</th>
                  <th>Price</th>
                  <th>Added</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {books.map((book, idx) => (
                  <tr key={book.id}>
                    <td style={{ color: 'var(--clr-text-3)', fontSize: '0.78rem' }}>
                      {pagination.page * pagination.size + idx + 1}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{book.title}</div>
                      <div style={{ color: 'var(--clr-text-2)', fontSize: '0.78rem', marginTop: 1 }}>{book.author}</div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--clr-text-3)' }}>{book.isbn}</td>
                    <td><span className="book-cat-pill">{book.category}</span></td>
                    <td>
                      <span style={{ fontWeight: 700, color: 'var(--clr-primary)', fontSize: '0.9rem' }}>{book.availableCopies}</span>
                      <span style={{ color: 'var(--clr-text-3)', fontSize: '0.82rem' }}>/{book.totalCopies}</span>
                    </td>
                    <td>
                      <span className={`badge badge-${book.available ? 'available' : 'unavailable'}`}>
                        {book.available ? 'Available' : 'Unavailable'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>{book.price ? `₹${book.price}` : '—'}</td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--clr-text-3)' }}>
                      {book.createdAt ? new Date(book.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-sm btn-outline" onClick={() => openEdit(book)} title="Edit book">✏️ Edit</button>
                        <button className="btn btn-sm btn-danger" onClick={() => setConfirmDel(book)}
                          disabled={deleting === book.id} title="Delete book">🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={pagination.page} totalPages={pagination.totalPages}
            totalElements={pagination.totalElements} size={pagination.size} onPageChange={fetchBooks} />
        </>
      )}

      {/* Add / Edit Modal */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditBook(null); }}
        title={editBook ? `Edit: ${editBook.title}` : 'Add New Book'} maxWidth="660px">
        <BookForm book={editBook} onSuccess={onSaveSuccess} onCancel={() => { setShowModal(false); setEditBook(null); }} />
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!confirmDel} onClose={() => setConfirmDel(null)} title="Delete Book">
        {confirmDel && (
          <>
            <p style={{ color: 'var(--clr-text-2)', marginBottom: 4, lineHeight: 1.6 }}>
              Are you sure you want to delete <strong>"{confirmDel.title}"</strong> by {confirmDel.author}?
            </p>
            <p style={{ fontSize: '0.85rem', color: 'var(--clr-text-3)', marginBottom: 20 }}>
              This will soft-delete the book and hide it from the catalog. Existing issue records are preserved.
            </p>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setConfirmDel(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={!!deleting}>
                {deleting ? <LoadingSpinner size="sm" text="Deleting…" /> : '🗑️ Yes, Delete'}
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
};

export default AdminBooksPage;
