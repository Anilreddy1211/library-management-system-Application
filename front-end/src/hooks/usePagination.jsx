import { useState } from 'react';

/**
 * usePagination — encapsulates common pagination state.
 *
 * @param {number} initialSize - items per page (default 10)
 *
 * @example
 * const { page, size, totalPages, totalElements, setPagination, goTo } = usePagination(12);
 */
const usePagination = (initialSize = 10) => {
  const [pagination, setPaginationState] = useState({
    page: 0,
    size: initialSize,
    totalPages: 0,
    totalElements: 0,
    last: false,
  });

  const setPagination = (data) => {
    setPaginationState(prev => ({
      ...prev,
      page:          data.page          ?? prev.page,
      size:          data.size          ?? prev.size,
      totalPages:    data.totalPages    ?? prev.totalPages,
      totalElements: data.totalElements ?? prev.totalElements,
      last:          data.last          ?? prev.last,
    }));
  };

  const goTo = (pageNum) => {
    setPaginationState(prev => ({ ...prev, page: pageNum }));
  };

  return {
    ...pagination,
    setPagination,
    goTo,
  };
};

export default usePagination;
