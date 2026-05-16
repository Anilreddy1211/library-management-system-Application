import api from './api';

export const issueService = {
  issueBook:    (data)          => api.post('/issues', data),

  /**
   * Return a book or report it as lost.
   * @param {number} id - issue ID
   * @param {object} data - { remarks?: string, action?: 'RETURN' | 'LOST' }
   */
  returnBook:   (id, data)      => api.put(`/issues/${id}/return`, data),

  getMyIssues:  (params)        => api.get('/issues/my', { params }),
  getAllIssues:  (params)        => api.get('/issues', { params }),
  getIssueById: (id)            => api.get(`/issues/${id}`),
};
