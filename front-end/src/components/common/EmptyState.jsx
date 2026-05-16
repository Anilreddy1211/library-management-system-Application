/**
 * EmptyState - shown when a list/table has no data.
 *
 * @example
 * <EmptyState icon="📚" title="No books found" message="Try a different search." action={<Link to="/books">Browse all</Link>} />
 */
const EmptyState = ({ icon = '📭', title = 'Nothing here yet', message = '', action = null }) => (
  <div className="empty-state">
    <div className="empty-icon">{icon}</div>
    <h3>{title}</h3>
    {message && <p>{message}</p>}
    {action && <div style={{ marginTop: 16 }}>{action}</div>}
  </div>
);

export default EmptyState;
