import Modal from './Modal';
import LoadingSpinner from './LoadingSpinner';

/**
 * ConfirmDialog - reusable confirmation modal.
 * Use for destructive actions like delete, deactivate, etc.
 *
 * @example
 * <ConfirmDialog
 *   isOpen={!!itemToDelete}
 *   onClose={() => setItemToDelete(null)}
 *   onConfirm={handleDelete}
 *   title="Delete Book"
 *   message={`Are you sure you want to delete "${itemToDelete?.title}"?`}
 *   confirmLabel="Delete"
 *   confirmVariant="danger"
 *   loading={deleting}
 * />
 */
const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel  = 'Cancel',
  confirmVariant = 'primary', // 'primary' | 'danger'
  loading = false,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="420px">
      <p style={{ color: 'var(--clr-text-2)', lineHeight: 1.6, marginBottom: 4 }}>
        {message}
      </p>
      <div className="modal-footer">
        <button
          className="btn btn-outline"
          onClick={onClose}
          disabled={loading}
        >
          {cancelLabel}
        </button>
        <button
          className={`btn btn-${confirmVariant}`}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading
            ? <LoadingSpinner size="sm" text="Please wait…" />
            : confirmLabel
          }
        </button>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
