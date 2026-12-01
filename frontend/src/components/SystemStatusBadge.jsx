export const SystemStatusBadge = ({ health, loading, error, onRefresh }) => {
  const dbConnected = health?.services?.database?.status === 'connected';
  const cloudinaryConfigured = health?.services?.cloudinary?.configured;

  return (
    <div className="rounded-2xl border border-soft-sand bg-soft-sand/40 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-mocha">
            Platform Foundation Status
          </p>
          <p className="mt-1 text-sm text-warm-charcoal/80">
            Live verification of Express API, MongoDB Atlas, and Cloudinary.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="cursor-pointer rounded-full border border-deep-chocolate/20 bg-deep-chocolate px-5 py-2 text-xs font-medium uppercase tracking-[0.18em] text-warm-ivory transition hover:bg-muted-mocha disabled:opacity-60"
        >
          {loading ? 'Checking...' : 'Refresh Status'}
        </button>
      </div>

      {error ? (
        <div className="mt-4 rounded-xl border border-muted-mocha/30 bg-warm-ivory px-4 py-3 text-xs text-deep-chocolate">
          Backend API offline or unreachable: {error}
        </div>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-soft-sand bg-warm-ivory px-4 py-3">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted-mocha">
              Express API
            </p>
            <p className="mt-1 text-sm font-medium text-deep-chocolate">
              {loading ? 'Checking...' : health?.status === 'ok' ? 'Connected' : 'Degraded'}
            </p>
          </div>

          <div className="rounded-xl border border-soft-sand bg-warm-ivory px-4 py-3">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted-mocha">
              MongoDB Atlas
            </p>
            <p className="mt-1 text-sm font-medium text-deep-chocolate">
              {loading ? 'Checking...' : dbConnected ? 'Connected' : 'Disconnected'}
            </p>
          </div>

          <div className="rounded-xl border border-soft-sand bg-warm-ivory px-4 py-3">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted-mocha">
              Cloudinary
            </p>
            <p className="mt-1 text-sm font-medium text-deep-chocolate">
              {loading
                ? 'Checking...'
                : cloudinaryConfigured
                  ? 'Configured'
                  : 'Not Configured'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
