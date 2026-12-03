import { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible dialog modal with Escape close and mobile-safe scroll container.
 */
export function AgpModal({ isOpen, title, subtitle, onClose, children, maxWidth = 'max-w-2xl' }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-primary/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="agp-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`bg-surface-card border border-outline rounded-t-xl sm:rounded-lg ${maxWidth} w-full p-5 sm:p-6 shadow-xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-outline pb-4">
          <div className="min-w-0">
            <h2 id="agp-modal-title" className="font-headline text-headline-md text-on-surface">
              {title}
            </h2>
            {subtitle ? (
              <p className="font-body text-body-md text-on-surface-muted mt-0.5">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-h-[44px] min-w-[44px] rounded-full hover:bg-surface flex items-center justify-center text-on-surface shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
