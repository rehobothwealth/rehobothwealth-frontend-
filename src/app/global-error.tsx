'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: '#0b1518',
          color: '#eef7f4',
          fontFamily: 'ui-sans-serif, system-ui, sans-serif',
          padding: '2rem',
          textAlign: 'center',
        }}
      >
        <main id="main-content">
          <p
            style={{
              fontSize: '0.75rem',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              opacity: 0.7,
            }}
          >
            RehobothWealth
          </p>
          <h1 style={{ marginTop: '0.75rem', fontSize: '1.5rem' }}>
            The application encountered a critical error
          </h1>
          <p style={{ marginTop: '0.75rem', maxWidth: '32rem', opacity: 0.78, lineHeight: 1.6 }}>
            No financial action was signed or submitted. Reload the application to try again.
          </p>
          {error.digest ? (
            <p style={{ marginTop: '0.5rem', fontSize: '0.75rem', opacity: 0.6 }}>
              Reference: {error.digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: '1.5rem',
              borderRadius: '0.5rem',
              border: '1px solid rgba(255,255,255,0.2)',
              background: '#0f766e',
              color: '#fff',
              padding: '0.65rem 1.2rem',
              fontSize: '0.875rem',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Reload application
          </button>
        </main>
      </body>
    </html>
  );
}
