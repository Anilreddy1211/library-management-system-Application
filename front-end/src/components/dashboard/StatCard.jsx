const StatCard = ({ icon, label, value, color = 'primary', trend }) => {
  const colorMap = {
    primary: { bg: 'var(--clr-primary-bg)', color: 'var(--clr-primary)' },
    success: { bg: 'var(--clr-success-bg)', color: 'var(--clr-success)' },
    warning: { bg: 'var(--clr-warning-bg)', color: 'var(--clr-warning)' },
    danger:  { bg: 'var(--clr-danger-bg)',  color: 'var(--clr-danger)' },
    accent:  { bg: '#FDF0E4', color: 'var(--clr-accent)' },
  };
  const { bg, color: iconColor } = colorMap[color] || colorMap.primary;

  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ background: bg, color: iconColor }}>
        {icon}
      </div>
      <div className="stat-value">{value?.toLocaleString() ?? '—'}</div>
      <div className="stat-label">{label}</div>
      {trend && (
        <div style={{ fontSize: '0.78rem', color: trend > 0 ? 'var(--clr-success)' : 'var(--clr-danger)' }}>
          {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% from last month
        </div>
      )}
    </div>
  );
};

export default StatCard;
