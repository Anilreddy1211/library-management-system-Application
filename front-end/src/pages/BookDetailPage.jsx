import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { bookService } from '../services/bookService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import IssueBookModal from '../components/books/IssueBookModal';
import { reservationService } from '../services/reservationService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import './BookDetailPage.css';

const BookDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { isAdmin, isMember } = useAuth();
  const { success, error: toastError } = useToast();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showIssue, setShowIssue] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [reserving, setReserving] = useState(false);
  const [reserveMsg, setReserveMsg] = useState('');

  useEffect(() => {
    loadBook();
  }, [id]);

  const loadBook = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await bookService.getBookById(id);
      setBook(response.data.data);
    } catch (err) {
      setError('Book not found or has been removed.');
    } finally {
      setLoading(false);
    }
  };

  const handleIssueSuccess = async () => {
    success(`"${book.title}" issued successfully.`);
    setShowIssue(false);
    await loadBook();
  };

  const handleReserve = async () => {
    if (!isMember()) return;

    try {
      setReserving(true);

      const response = await reservationService.reserveBook(book.id);
      const message =
        response?.data?.message || 'Book reserved successfully.';

      setReserveMsg(message);
      success(message);
      await loadBook();
    } catch (err) {
      toastError(
        err?.response?.data?.message ||
          'Failed to reserve. Please try again.'
      );
    } finally {
      setReserving(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return '—';

    return new Date(date).toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
    });
  };

  const categoryColors = {
    Programming: '#1B5E6E',
    Fiction: '#7B4D8E',
    History: '#8E5A2B',
    'Self-Help': '#2B7A4A',
    Business: '#3A5E9B',
    'Computer Science': '#1B5E6E',
  };

  const categoryColor =
    categoryColors[book?.category] || '#5C5650';

  if (loading) {
    return (
      <LoadingSpinner
        fullPage
        text="Loading book details..."
      />
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <button
          className="btn btn-ghost"
          onClick={() => navigate(-1)}
          style={{ marginBottom: 20 }}
        >
          ← Back
        </button>

        <div className="alert alert-error">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container fade-in">
      {/* Breadcrumb */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 24,
          fontSize: '0.875rem',
          color: 'var(--clr-text-3)',
        }}
      >
        <Link
          to="/books"
          style={{
            color: 'var(--clr-primary)',
            textDecoration: 'none',
            fontWeight: 500,
          }}
        >
          Books
        </Link>

        <span>›</span>
        <span>{book.category}</span>
        <span>›</span>

        <span
          style={{
            color: 'var(--clr-text-2)',
          }}
        >
          {book.title}
        </span>
      </div>

      <div className="book-detail-layout">
        {/* Left Side */}
        <div className="book-detail-cover-wrap">
          <div
            className="book-detail-cover"
            style={{
              '--cat-color': categoryColor,
            }}
          >
            {book.coverImageUrl && !imgError ? (
              <img
                src={book.coverImageUrl}
                alt={book.title}
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="detail-cover-placeholder">
                <span className="detail-cover-initial">
                  {book.title?.charAt(0)}
                </span>
              </div>
            )}
          </div>

          {/* Availability */}
          <div
            className={`detail-availability ${
              book.available
                ? 'avail-yes'
                : 'avail-no'
            }`}
          >
            <span style={{ fontSize: '1.2rem' }}>
              {book.available ? '✅' : '📕'}
            </span>

            <div>
              <div className="avail-label">
                {book.available
                  ? 'Available'
                  : 'Not Available'}
              </div>

              <div className="avail-copies">
                {book.availableCopies} of{' '}
                {book.totalCopies} copies free
              </div>
            </div>
          </div>

          {/* Member Actions */}
          {isMember() ? (
            book.available ? (
              <button
                className="btn btn-primary btn-lg"
                style={{
                  width: '100%',
                  marginTop: 12,
                  justifyContent: 'center',
                }}
                onClick={() => setShowIssue(true)}
              >
                📚 Issue This Book
              </button>
            ) : (
              <div
                style={{
                  marginTop: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                {reserveMsg ? (
                  <div className="alert alert-success">
                    ✅ {reserveMsg}
                  </div>
                ) : (
                  <button
                    className="btn btn-outline btn-lg"
                    style={{
                      width: '100%',
                      justifyContent:
                        'center',
                    }}
                    onClick={handleReserve}
                    disabled={reserving}
                  >
                    {reserving
                      ? '⏳ Reserving...'
                      : '🔖 Reserve This Book'}
                  </button>
                )}

                <p
                  style={{
                    fontSize: '0.8rem',
                    textAlign: 'center',
                    color:
                      'var(--clr-text-3)',
                    margin: 0,
                  }}
                >
                  Get notified when a copy
                  becomes available
                </p>
              </div>
            )
          ) : (
            <Link
              to="/login"
              className="btn btn-accent btn-lg"
              style={{
                width: '100%',
                marginTop: 12,
                justifyContent: 'center',
              }}
            >
              🚀 Sign Up to Borrow
            </Link>
          )}

          {/* Admin Button */}
          {isAdmin() && (
            <Link
              to="/admin/books"
              className="btn btn-outline btn-sm"
              style={{
                width: '100%',
                marginTop: 8,
                textAlign: 'center',
              }}
            >
              ✏️ Edit in Admin Panel
            </Link>
          )}
        </div>

        {/* Right Side */}
        <div className="book-detail-info">
          <div
            className="book-detail-category-tag"
            style={{
              color: categoryColor,
              background: `${categoryColor}16`,
            }}
          >
            {book.category}
          </div>

          <h1 className="book-detail-title">
            {book.title}
          </h1>

          <p className="book-detail-author">
            by <strong>{book.author}</strong>
          </p>

          {book.description && (
            <div className="book-detail-description">
              <h3>About this book</h3>
              <p>{book.description}</p>
            </div>
          )}

          <div className="book-detail-meta-grid">
            {[
              {
                label: 'ISBN',
                value: book.isbn,
              },
              {
                label: 'Publisher',
                value:
                  book.publisher || '—',
              },
              {
                label: 'Published',
                value: formatDate(
                  book.publishedDate
                ),
              },
              {
                label: 'Price',
                value: book.price
                  ? `₹${book.price}`
                  : '—',
              },
              {
                label: 'Total Copies',
                value: book.totalCopies,
              },
              {
                label: 'Available',
                value:
                  book.availableCopies,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="meta-item"
              >
                <div className="meta-label">
                  {item.label}
                </div>

                <div className="meta-value">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <IssueBookModal
        book={book}
        isOpen={showIssue}
        onClose={() => setShowIssue(false)}
        onSuccess={handleIssueSuccess}
      />
    </div>
  );
};

export default BookDetailPage;