import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * A panel that slides up from the bottom on phones and shows as a centred
 * dialog on wider screens. Closes on the backdrop, the X, or Escape.
 */
const BottomSheet = ({ open, onClose, title, children, footer }) => {
    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => e.key === 'Escape' && onClose?.();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
    }, [open, onClose]);

    if (!open) return null;
    return createPortal(
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
            <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40 motion-safe:animate-[backdrop-in_150ms_ease-out]" />
            <div className="relative w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-lg max-h-[85vh] flex flex-col pb-safe motion-safe:animate-[sheet-up_200ms_ease-out]">
                <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
                    <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
                    <button type="button" onClick={onClose} aria-label="Close"
                        className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-text-secondary hover:bg-surface-1">
                        <X size={20} strokeWidth={1.75} />
                    </button>
                </div>
                <div className="px-5 pb-5 overflow-y-auto">{children}</div>
                {footer && <div className="px-5 py-4 border-t border-border">{footer}</div>}
            </div>
        </div>,
        document.body,
    );
};

export default BottomSheet;
