/**
 * Shared utility functions for the Library Management System frontend
 */

/**
 * Format a date string to a human-readable locale string
 * @param {string|null} dateStr - ISO date string
 * @param {object} opts - Intl.DateTimeFormat options override
 */
export const formatDate = (dateStr, opts) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', opts || {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

/**
 * Format a date as relative time ("3 days ago", "in 5 days")
 * @param {string} dateStr
 */
export const formatRelativeDate = (dateStr) => {
  if (!dateStr) return '—';
  const diff = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
  if (diff === 0)  return 'Today';
  if (diff === 1)  return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1)    return `In ${diff} days`;
  return `${Math.abs(diff)} days ago`;
};

/**
 * Calculate overdue days from a due date
 * @param {string} dueDate - ISO date string
 * @returns {number} - positive = overdue days, 0 = not overdue
 */
export const calcOverdueDays = (dueDate) => {
  if (!dueDate) return 0;
  const days = Math.floor((new Date() - new Date(dueDate)) / (1000 * 60 * 60 * 24));
  return Math.max(0, days);
};

/**
 * Compute fine amount from overdue days
 * @param {number} overdueDays
 * @param {number} finePerDay - default ₹1
 */
export const calcFine = (overdueDays, finePerDay = 1) =>
  (overdueDays * finePerDay).toFixed(2);

/**
 * Truncate a string to maxLen with ellipsis
 */
export const truncate = (str, maxLen = 60) => {
  if (!str) return '';
  return str.length > maxLen ? str.slice(0, maxLen) + '…' : str;
};

/**
 * Get CSS class for an issue status badge
 */
export const getStatusBadgeClass = (status, overdue) => {
  if (overdue || status === 'OVERDUE') return 'badge badge-overdue';
  if (status === 'RETURNED')           return 'badge badge-returned';
  if (status === 'LOST')               return 'badge badge-lost';
  return 'badge badge-issued';
};

/**
 * Get human-readable label for issue status
 */
export const getStatusLabel = (status, overdue) => {
  if (overdue || status === 'OVERDUE') return 'Overdue';
  if (status === 'RETURNED')           return 'Returned';
  if (status === 'LOST')               return 'Lost';
  return 'Issued';
};

/**
 * Build a default due date string (N days from today)
 * @param {number} days - default 14
 */
export const defaultDueDate = (days = 14) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

/**
 * Minimum future date for date inputs (tomorrow)
 */
export const minFutureDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
};

/**
 * Extract an API error message from an Axios error object
 */
export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  return err?.response?.data?.message || err?.message || fallback;
};

/**
 * Format currency as Indian Rupees
 */
export const formatRupees = (amount) => {
  if (amount == null || amount === 0) return '₹0';
  return `₹${Number(amount).toFixed(2)}`;
};
