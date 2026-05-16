const API = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

/**
 * reportService — triggers CSV downloads directly from the backend.
 * Uses fetch instead of axios so we can handle blob responses cleanly.
 */
export const reportService = {
  async downloadCSV(endpoint, filename) {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API}/reports/${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  exportTransactions:  (status = '') => reportService.downloadCSV(`transactions${status ? `?status=${status}` : ''}`, 'transactions'),
  exportOverdue:       ()             => reportService.downloadCSV('overdue',  'overdue_books'),
  exportPayments:      ()             => reportService.downloadCSV('payments', 'payments'),
};
