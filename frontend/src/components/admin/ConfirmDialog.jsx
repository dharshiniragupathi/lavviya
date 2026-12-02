import { AlertTriangle, X } from 'lucide-react';
import { Btn } from '../ui';

export const ConfirmDialog = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
  secondaryAction = null,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className="absolute inset-0 bg-deep-chocolate/50 backdrop-blur-xs"
        onClick={loading ? undefined : onCancel}
      />
      <div className="relative w-full max-w-md rounded-2xl border border-soft-sand bg-warm-ivory p-6 shadow-2xl">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="absolute right-4 top-4 text-muted-mocha hover:text-deep-chocolate disabled:opacity-40"
          aria-label="Close dialog"
        >
          <X size={18} />
        </button>

        <div className="flex items-start gap-4">
          <div
            className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${
              variant === 'danger'
                ? 'bg-red-100 text-red-700'
                : 'bg-soft-sand text-deep-chocolate'
            }`}
          >
            <AlertTriangle size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              id="confirm-dialog-title"
              className="font-display text-xl text-deep-chocolate"
            >
              {title}
            </h3>
            {description && (
              <p className="mt-2 text-sm leading-relaxed text-muted-mocha">
                {description}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Btn variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Btn>
          {secondaryAction && (
            <Btn
              variant="champagne"
              onClick={secondaryAction.onClick}
              disabled={loading}
            >
              {secondaryAction.label}
            </Btn>
          )}
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center justify-center rounded-full px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] transition-all disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-red-700 text-warm-ivory hover:bg-red-800'
                : 'bg-deep-chocolate text-warm-ivory hover:bg-muted-mocha'
            }`}
          >
            {loading ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

