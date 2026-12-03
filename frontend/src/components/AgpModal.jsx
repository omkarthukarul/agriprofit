import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { useAgpTranslation } from '../i18n/AgpI18n.jsx';

export function AgpModal({ isOpen, title, subtitle, onClose, children, maxWidth = 'max-w-2xl' }) {
  const { t } = useAgpTranslation();
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return undefined;
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => {
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 open:flex items-end sm:items-center justify-center m-0 p-0 sm:p-4 h-full w-full max-w-none max-h-none bg-transparent backdrop:bg-primary/60"
      aria-labelledby={titleId}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        className={`bg-surface-card border border-outline rounded-t-xl sm:rounded-lg ${maxWidth} w-full p-5 sm:p-6 shadow-xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-outline pb-4">
          <div className="min-w-0">
            <h2 id={titleId} className="font-headline text-headline-md text-on-surface">
              {title}
            </h2>
            {subtitle ? (
              <p className="font-body text-body-md text-on-surface-muted mt-0.5">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close dialog')}
            className="min-h-[44px] min-w-[44px] rounded-full hover:bg-surface flex items-center justify-center text-on-surface shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
