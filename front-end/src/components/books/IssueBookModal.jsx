import { useState } from 'react';
import Modal from '../common/Modal';
import LoadingSpinner from '../common/LoadingSpinner';
import { issueService } from '../../services/issueService';

const IssueBookModal = ({ book, isOpen, onClose, onSuccess }) => {
  const today = new Date();
  const defaultDue = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000)
    .toISOString().split('T')[0];

  const [dueDate, setDueDate] = useState(defaultDue);
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const minDate = new Date(today.getTime() + 24 * 60 * 60 * 1000)
    .toISOString().split('T')[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await issueService.issueBook({ bookId: book.id, dueDate, remarks });
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to issue book. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!book) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Issue Book">
      <div style={{ marginBottom: 20 }}>
        <div style={{
          background: 'var(--clr-bg)', borderRadius: 'var(--radius-sm)',
          padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'flex-start'
        }}>
          <span style={{ fontSize: '1.8rem' }}>📖</span>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{book.title}</div>
            <div style={{ color: 'var(--clr-text-2)', fontSize: '0.85rem' }}>by {book.author}</div>
            <div style={{ color: 'var(--clr-text-3)', fontSize: '0.8rem', marginTop: 4 }}>
              ISBN: {book.isbn} &nbsp;·&nbsp; {book.availableCopies} copies available
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Issue Date</label>
            <input
              className="form-input"
              type="date"
              value={today.toISOString().split('T')[0]}
              disabled
            />
          </div>

          <div className="form-group">
            <label className="form-label">Due Date *</label>
            <input
              className="form-input"
              type="date"
              value={dueDate}
              min={minDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
            <span style={{ fontSize: '0.78rem', color: 'var(--clr-text-3)' }}>
              Default: 14 days. Fine of ₹1/day applies after due date.
            </span>
          </div>

          <div className="form-group">
            <label className="form-label">Remarks (optional)</label>
            <textarea
              className="form-input"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Any notes..."
              rows={2}
              style={{ resize: 'vertical' }}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <LoadingSpinner size="sm" text="Issuing..." /> : '📤 Issue Book'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default IssueBookModal;
