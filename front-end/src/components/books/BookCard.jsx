import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './BookCard.css';

const BookCard = ({ book, onIssue, showIssueButton = true, isGuest = false }) => {
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);

  const categoryColors = {
    Programming: '#1B5E6E',
    Fiction: '#7B4D8E',
    History: '#8E5A2B',
    'Self-Help': '#2B7A4A',
    Business: '#3A5E9B',
    'Computer Science': '#1B5E6E',
    default: '#5C5650',
  };
  const catColor = categoryColors[book.category] || categoryColors.default;

  return (
    <div className="book-card card card-hover" onClick={() => navigate(`/books/${book.id}`)}>
      {/* Cover */}
      <div className="book-cover" style={{ '--cat-color': catColor }}>
        {book.coverImageUrl && !imgError ? (
          <img
            src={book.coverImageUrl}
            alt={book.title}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="book-cover-placeholder">
            <span className="book-cover-initial">{book.title?.[0]}</span>
            <span className="book-cover-label">📖</span>
          </div>
        )}
        <span className={`book-availability-badge ${book.available ? 'available' : 'unavailable'}`}>
          {book.available ? '✓ Available' : '✗ Unavailable'}
        </span>
      </div>

      {/* Info */}
      <div className="book-info">
        <div className="book-category-tag" style={{ color: catColor, background: `${catColor}14` }}>
          {book.category}
        </div>
        <h3 className="book-title">{book.title}</h3>
        <p className="book-author">by {book.author}</p>
        <p className="book-isbn">ISBN: {book.isbn}</p>

        <div className="book-copies">
          <span className="copies-available">{book.availableCopies}</span>
          <span className="copies-sep">/</span>
          <span className="copies-total">{book.totalCopies}</span>
          <span className="copies-label">copies available</span>
        </div>

        {showIssueButton && !isGuest && (
          <button
            className={`btn btn-sm book-issue-btn ${book.available ? 'btn-primary' : 'btn-outline'}`}
            disabled={!book.available}
            onClick={(e) => { e.stopPropagation(); onIssue && onIssue(book); }}
          >
            {book.available ? 'Issue Book' : 'Not Available'}
          </button>
        )}
        {showIssueButton && isGuest && (
          <a
            href="/login"
            className="btn btn-sm book-issue-btn btn-outline"
            style={{ textAlign: 'center', color: 'var(--clr-accent)' }}
            onClick={(e) => e.stopPropagation()}
          >
            🔒 Sign Up to Borrow
          </a>
        )}
      </div>
    </div>
  );
};

export default BookCard;
