import api from './api';

export const bookService = {
  getAllBooks: (params) => api.get('/books', { params }),
  searchBooks: (params) => api.get('/books/search', { params }),
  getAvailableBooks: (params) => api.get('/books/available', { params }),
  getBookById: (id) => api.get(`/books/${id}`),
  getCategories: () => api.get('/books/categories'),
  createBook: (data) => api.post('/books', data),
  updateBook: (id, data) => api.put(`/books/${id}`, data),
  deleteBook: (id) => api.delete(`/books/${id}`),
};
