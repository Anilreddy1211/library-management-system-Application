const LoadingSpinner = ({ fullPage = false, size = 'md', text = '' }) => {
  const spinnerStyle = {
    display: 'inline-block',
    width: size === 'sm' ? 18 : size === 'lg' ? 48 : 32,
    height: size === 'sm' ? 18 : size === 'lg' ? 48 : 32,
    border: `${size === 'sm' ? 2 : 3}px solid var(--clr-border)`,
    borderTopColor: 'var(--clr-primary)',
    borderRadius: '50%',
    animation: 'spin 0.7s linear infinite',
  };

  if (fullPage) {
    return (
      <div style={{
        position: 'fixed', inset: 0,
        background: 'rgba(247,245,240,0.9)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 9999,
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div style={spinnerStyle} />
          {text && <p style={{ color: 'var(--clr-text-2)', fontSize: '0.9rem' }}>{text}</p>}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <div style={spinnerStyle} />
      {text && <span style={{ color: 'var(--clr-text-2)', fontSize: '0.875rem' }}>{text}</span>}
    </div>
  );
};

export default LoadingSpinner;
