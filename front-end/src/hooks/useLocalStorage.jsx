import { useState, useEffect } from 'react';

/**
 * useLocalStorage — like useState but persists the value in localStorage.
 * Useful for remembering user preferences like view mode, sort order, page size.
 *
 * @param {string} key        - localStorage key
 * @param {*}      initialVal - default value if key not found
 *
 * @example
 * const [pageSize, setPageSize] = useLocalStorage('books_page_size', 12);
 * const [viewMode, setViewMode] = useLocalStorage('books_view_mode', 'grid');
 */
const useLocalStorage = (key, initialVal) => {
  const [value, setValue] = useState(() => {
    try {
      const stored = window.localStorage.getItem(key);
      return stored !== null ? JSON.parse(stored) : initialVal;
    } catch {
      return initialVal;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Safari private mode or storage quota exceeded — fail silently
    }
  }, [key, value]);

  return [value, setValue];
};

export default useLocalStorage;
