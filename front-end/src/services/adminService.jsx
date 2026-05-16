import api from './api';

export const adminService = {
  getDashboard:   ()                    => api.get('/admin/dashboard'),
  getAllUsers:     (params)              => api.get('/admin/users', { params }),
  updateUserRole: (id, role)            => api.put(`/admin/users/${id}/role`, null, { params: { role } }),
  deactivateUser: (id)                  => api.delete(`/admin/users/${id}`),
  waiveFine:      (issueId)             => api.put(`/admin/issues/${issueId}/waive-fine`),
  markLost:       (issueId, remarks='') => api.put(`/admin/issues/${issueId}/mark-lost`, null, { params: { remarks } }),
  triggerOverdueCheck: ()               => api.post('/admin/trigger-overdue-check'),
};
