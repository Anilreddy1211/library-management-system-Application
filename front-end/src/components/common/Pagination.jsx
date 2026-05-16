const Pagination = ({ page, totalPages, totalElements, size, onPageChange }) => {
  if (totalPages <= 1) return null;

  const start = page * size + 1;
  const end = Math.min((page + 1) * size, totalElements);

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    let startPage = Math.max(0, page - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages - 1, startPage + maxVisible - 1);
    if (endPage - startPage < maxVisible - 1) {
      startPage = Math.max(0, endPage - maxVisible + 1);
    }
    for (let i = startPage; i <= endPage; i++) pages.push(i);
    return pages;
  };

  return (
    <div className="pagination">
      <span className="pagination-info">{start}–{end} of {totalElements}</span>
      <button
        className="pagination-btn"
        onClick={() => onPageChange(0)}
        disabled={page === 0}
        title="First page"
      >«</button>
      <button
        className="pagination-btn"
        onClick={() => onPageChange(page - 1)}
        disabled={page === 0}
        title="Previous"
      >‹</button>

      {getPageNumbers().map(p => (
        <button
          key={p}
          className={`pagination-btn ${p === page ? 'active' : ''}`}
          onClick={() => onPageChange(p)}
        >
          {p + 1}
        </button>
      ))}

      <button
        className="pagination-btn"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages - 1}
        title="Next"
      >›</button>
      <button
        className="pagination-btn"
        onClick={() => onPageChange(totalPages - 1)}
        disabled={page >= totalPages - 1}
        title="Last page"
      >»</button>
    </div>
  );
};

export default Pagination;
