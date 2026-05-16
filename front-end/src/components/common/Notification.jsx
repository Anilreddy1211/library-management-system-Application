/**
 * Notification - inline alert banner for success / error / warning / info.
 * Pairs with the useNotification hook.
 *
 * @param {{ type: string, message: string } | null} notification
 * @param {Function} onClose
 */
const Notification = ({ notification, onClose }) => {
  if (!notification) return null;

  const icons = {
    success: '✅',
    error:   '⚠️',
    warning: '⚡',
    info:    'ℹ️',
  };

  return (
    <div
      className={`alert alert-${notification.type}`}
      style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
      role="alert"
    >
      <span>{icons[notification.type] || 'ℹ️'} {notification.message}</span>
      {onClose && (
        <button
          onClick={onClose}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'inherit', fontSize: '1rem', padding: '0 4px',
            opacity: 0.7, marginLeft: 12,
          }}
          aria-label="Dismiss"
        >
          ✕
        </button>
      )}
    </div>
  );
};

export default Notification;
