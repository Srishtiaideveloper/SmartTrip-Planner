import { useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';

/**
 * Reusable confirmation dialog for destructive actions (e.g., delete).
 * Uses glassmorphism design and keyboard support (Escape to close).
 *
 * Props:
 *  - isOpen: boolean
 *  - title: string
 *  - message: string
 *  - confirmLabel: string (default: 'Delete')
 *  - cancelLabel: string (default: 'Cancel')
 *  - variant: 'danger' | 'warning' (default: 'danger')
 *  - onConfirm: () => void
 *  - onCancel: () => void
 *  - loading: boolean (optional)
 */
export default function ConfirmDialog({
  isOpen,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
  loading = false,
}) {
  const cancelRef = useRef(null);

  // Focus cancel button on open, trap Escape key
  useEffect(() => {
    if (!isOpen) return;

    cancelRef.current?.focus();

    const handleKey = (e) => {
      if (e.key === 'Escape') onCancel?.();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const isDanger = variant === 'danger';
  const iconBg = isDanger ? 'from-red-500/20 to-rose-500/20' : 'from-amber-500/20 to-yellow-500/20';
  const iconColor = isDanger ? 'text-red-400' : 'text-amber-400';
  const btnBg = isDanger
    ? 'bg-gradient-to-r from-red-500 to-rose-500 shadow-red-500/25 hover:shadow-red-500/40'
    : 'bg-gradient-to-r from-amber-500 to-yellow-500 shadow-amber-500/25 hover:shadow-amber-500/40';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onCancel}
      />

      {/* Dialog */}
      <div className="relative z-10 w-full max-w-sm bg-slate-900/95 border border-white/10 rounded-2xl p-6 shadow-2xl animate-in zoom-in-95 duration-200">
        {/* Close button */}
        <button
          onClick={onCancel}
          className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/10 transition-all duration-200"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Icon */}
        <div className={`w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br ${iconBg} border border-white/5 flex items-center justify-center`}>
          <AlertTriangle className={`w-7 h-7 ${iconColor}`} />
        </div>

        {/* Content */}
        <h3 className="text-lg font-bold text-white text-center mb-2">{title}</h3>
        <p className="text-sm text-slate-400 text-center leading-relaxed mb-6">{message}</p>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            ref={cancelRef}
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-2.5 rounded-xl border border-white/10 text-slate-300 text-sm font-medium hover:bg-white/5 hover:border-white/20 transition-all duration-300 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-lg transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed ${btnBg}`}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Processing...
              </span>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
