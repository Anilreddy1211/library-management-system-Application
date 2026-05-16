import { useState, useEffect } from 'react';
import LoadingSpinner from '../common/LoadingSpinner';
import { bookService } from '../../services/bookService';

const CATEGORIES = [
  'Fiction', 'Non-Fiction', 'Programming', 'Computer Science',
  'History', 'Self-Help', 'Business', 'Science', 'Biography',
  'Philosophy', 'Art', 'Children', 'Other'
];

const BookForm = ({ book, onSuccess, onCancel }) => {
  const isEdit = !!book;
  const [form, setForm] = useState({
    title: '', author: '', isbn: '', category: '',
    description: '', publisher: '', publishedDate: '',
    coverImageUrl: '', totalCopies: 1, price: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (book) {
      setForm({
        title: book.title || '',
        author: book.author || '',
        isbn: book.isbn || '',
        category: book.category || '',
        description: book.description || '',
        publisher: book.publisher || '',
        publishedDate: book.publishedDate || '',
        coverImageUrl: book.coverImageUrl || '',
        totalCopies: book.totalCopies || 1,
        price: book.price || '',
      });
    }
  }, [book]);

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (!form.author.trim()) errs.author = 'Author is required';
    if (!form.isbn.trim()) errs.isbn = 'ISBN is required';
    if (form.isbn.length < 10) errs.isbn = 'ISBN must be at least 10 characters';
    if (!form.category) errs.category = 'Category is required';
    if (!form.totalCopies || form.totalCopies < 1) errs.totalCopies = 'Must be at least 1';
    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setLoading(true);
    setServerError('');
    try {
      const payload = { ...form, totalCopies: parseInt(form.totalCopies), price: form.price || null };
      if (isEdit) {
        await bookService.updateBook(book.id, payload);
      } else {
        await bookService.createBook(payload);
      }
      onSuccess?.();
    } catch (err) {
      setServerError(err.response?.data?.message || 'Failed to save book.');
    } finally {
      setLoading(false);
    }
  };

  const Field = ({ name, label, type = 'text', required, placeholder, colSpan }) => (
    <div className="form-group" style={colSpan === 2 ? { gridColumn: '1/-1' } : {}}>
      <label className="form-label">{label}{required && ' *'}</label>
      <input
        className={`form-input ${errors[name] ? 'input-error' : ''}`}
        type={type}
        name={name}
        value={form[name]}
        onChange={handleChange}
        placeholder={placeholder}
        style={errors[name] ? { borderColor: 'var(--clr-danger)' } : {}}
      />
      {errors[name] && <span className="form-error">{errors[name]}</span>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit}>
      {serverError && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>⚠️ {serverError}</div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 8 }}>
        <Field name="title" label="Title" required placeholder="Book title" colSpan={2} />
        <Field name="author" label="Author" required placeholder="Author name" />
        <Field name="isbn" label="ISBN" required placeholder="e.g. 978-0132350884" />

        <div className="form-group">
          <label className="form-label">Category *</label>
          <select
            className={`form-input form-select ${errors.category ? 'input-error' : ''}`}
            name="category"
            value={form.category}
            onChange={handleChange}
            style={errors.category ? { borderColor: 'var(--clr-danger)' } : {}}
          >
            <option value="">Select category</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          {errors.category && <span className="form-error">{errors.category}</span>}
        </div>

        <Field name="totalCopies" label="Total Copies" type="number" required />
        <Field name="price" label="Price (₹)" type="number" placeholder="0.00" />
        <Field name="publisher" label="Publisher" placeholder="Publisher name" />
        <Field name="publishedDate" label="Published Date" type="date" />
        <Field name="coverImageUrl" label="Cover Image URL" placeholder="https://..." colSpan={2} />

        <div className="form-group" style={{ gridColumn: '1/-1' }}>
          <label className="form-label">Description</label>
          <textarea
            className="form-input"
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Brief description of the book..."
            rows={3}
            style={{ resize: 'vertical' }}
          />
        </div>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-outline" onClick={onCancel} disabled={loading}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading
            ? <LoadingSpinner size="sm" text="Saving..." />
            : isEdit ? '💾 Update Book' : '➕ Add Book'
          }
        </button>
      </div>
    </form>
  );
};

export default BookForm;
