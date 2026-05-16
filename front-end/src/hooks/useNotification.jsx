import { useState, useCallback } from 'react';

/**
 * Simple notification hook for success/error messages with auto-dismiss.
 *
 * @example
 * const { notification, notify, clearNotification } = useNotification();
 * notify('success', 'Book issued successfully!');
 * // ...
 * {notification && <div className={`alert alert-${notification.type}`}>{notification.message}</div>}
 */
const useNotification = (autoDismissMs = 4000) => {
  const [notification, setNotification] = useState(null); // { type: 'success'|'error'|'warning'|'info', message }

  const notify = useCallback((type, message) => {
    setNotification({ type, message });
    if (autoDismissMs > 0) {
      setTimeout(() => setNotification(null), autoDismissMs);
    }
  }, [autoDismissMs]);

  const clearNotification = useCallback(() => setNotification(null), []);

  return { notification, notify, clearNotification };
};

export default useNotification;
