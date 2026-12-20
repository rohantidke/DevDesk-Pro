import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, Loader2 } from 'lucide-react';

export const LoadingSpinner = ({ label = 'Loading...', fullScreen = false }) => (
  <div
    className={`flex flex-col items-center justify-center gap-3 text-[#64748b] ${
      fullScreen ? 'min-h-screen bg-white' : 'py-16'
    }`}
    role="status"
  >
    <Loader2 className="h-6 w-6 animate-spin text-[#2563eb]" />
    <span className="text-xs font-medium tracking-wide">{label}</span>
  </div>
);

export const PageSkeleton = () => (
  <div className="animate-pulse space-y-6" aria-hidden="true">
    <div className="flex items-center justify-between">
      <div className="space-y-2">
        <div className="h-6 w-48 rounded-md bg-slate-100" />
        <div className="h-3.5 w-72 rounded bg-slate-100" />
      </div>
      <div className="h-9 w-32 rounded-[10px] bg-slate-100" />
    </div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="dd-card h-28 p-5">
          <div className="h-3 w-20 rounded bg-slate-100" />
          <div className="mt-4 h-7 w-16 rounded bg-slate-100" />
        </div>
      ))}
    </div>
    <div className="dd-card h-72" />
  </div>
);

export const EmptyState = ({ title = 'No data found', description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-6 py-12 text-center">
    <div className="mb-3 rounded-full bg-white p-3 text-[#64748b] shadow-xs ring-1 ring-[#e2e8f0]">
      <Inbox className="h-5 w-5" />
    </div>
    <h3 className="text-sm font-semibold text-[#0f172a]">{title}</h3>
    {description && <p className="mt-1 max-w-sm text-xs text-[#64748b]">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorState = ({ message = 'Unable to load data.', onRetry }) => (
  <div
    className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center"
    role="alert"
  >
    <AlertTriangle className="mb-2 h-6 w-6 text-[#dc2626]" />
    <p className="text-sm font-medium text-[#dc2626]">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-[10px] bg-[#dc2626] px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
      >
        Try again
      </button>
    )}
  </div>
);

export const ConfirmDialog = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-[1px]">
      <div
        className="w-full max-w-md rounded-[14px] border border-[#e2e8f0] bg-white p-6 shadow-xl"
        role="dialog"
        aria-modal="true"
      >
        <h3 className="text-base font-semibold text-[#0f172a]">{title}</h3>
        <p className="mt-2 text-sm text-[#64748b]">{message}</p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-[10px] border border-[#e2e8f0] bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] transition hover:bg-[#eff6ff] hover:text-[#2563eb] disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`rounded-[10px] px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-60 ${
              variant === 'danger'
                ? 'bg-[#dc2626] hover:bg-red-700'
                : 'bg-[#2563eb] hover:bg-[#1d4ed8]'
            }`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const Pagination = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.total === 0) return null;

  const { page, totalPages, total, limit } = pagination;
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[#e2e8f0] bg-white px-4 py-3 sm:flex-row">
      <p className="text-xs text-[#64748b]">
        Showing <span className="font-semibold text-[#0f172a]">{start}</span> to{' '}
        <span className="font-semibold text-[#0f172a]">{end}</span> of{' '}
        <span className="font-semibold text-[#0f172a]">{total}</span> results
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 rounded-[10px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-medium text-[#0f172a] transition hover:bg-[#eff6ff] hover:text-[#2563eb] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>
        <span className="px-2 text-xs font-medium text-[#64748b]">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 rounded-[10px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-medium text-[#0f172a] transition hover:bg-[#eff6ff] hover:text-[#2563eb] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
