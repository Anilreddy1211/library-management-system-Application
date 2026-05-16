import { useState, useEffect, useCallback } from 'react';
import { bookService } from '../services/bookService';

export const useBooks = (initialParams = {}) => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({ page: 0, totalPages: 0, totalElements: 0 });
  const [params, setParams] = useState({ page: 0, size: 10, ...initialParams });

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const hasSearch = params.search || params.category;
      const res = hasSearch
        ? await bookService.searchBooks(params)
        : await bookService.getAllBooks(params);
      const data = res.data.data;
      setBooks(data.content);
      setPagination({ page: data.page, totalPages: data.totalPages, totalElements: data.totalElements });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch books');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => { fetchBooks(); }, [fetchBooks]);

  return { books, loading, error, pagination, params, setParams, refetch: fetchBooks };
};
