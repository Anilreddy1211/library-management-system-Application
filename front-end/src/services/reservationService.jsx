import api from './api';

export const reservationService = {
  /** Reserve an unavailable book — queues the current user */
  reserveBook:       (bookId)          => api.post(`/reservations/${bookId}`),

  /** Cancel a reservation */
  cancelReservation: (id)              => api.delete(`/reservations/${id}`),

  /** Get current user's reservations */
  getMyReservations: (params)          => api.get('/reservations/my', { params }),

  /** Admin: get all reservations */
  getAllReservations: (params)          => api.get('/reservations', { params }),
};
