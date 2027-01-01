import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../Services/formatters';

export const Modal = ({
    isOpen,
    onClose,
    title,
    description,
    children,
    maxWidth = 'md',
    showCloseButton = true,
}) => {
    const boxRef = useRef(null);
    // Simpan onClose di ref: parent sering memberi fungsi inline baru tiap
    // render, dan effect tidak boleh jalan ulang (mencuri fokus) karenanya.
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useEffect(() => {
        if (!isOpen) return undefined;
        document.body.style.overflow = 'hidden';
        const previouslyFocused = document.activeElement;
        const focusTimer = window.setTimeout(() => {
            const first = boxRef.current?.querySelector('input, textarea, select, button:not([aria-label="Tutup"])');
            (first || boxRef.current)?.focus?.();
        }, 50);
        const onKeyDown = (event) => {
            if (event.key === 'Escape') onCloseRef.current();
            if (event.key === 'Tab' && boxRef.current) {
                const focusable = boxRef.current.querySelectorAll(
                    'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href]'
                );
                if (!focusable.length) return;
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = 'unset';
            window.clearTimeout(focusTimer);
            document.removeEventListener('keydown', onKeyDown);
            previouslyFocused?.focus?.();
        };
    }, [isOpen]);

    if (!isOpen) return null;

    const maxWidths = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
        '2xl': 'max-w-2xl',
        '3xl': 'max-w-3xl',
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6">
            {/* Backdrop */}
            <div
                className="animate-backdrop fixed inset-0 bg-slate-950/50 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />

            {/* Modal Box */}
            <div
                ref={boxRef}
                role="dialog"
                aria-modal="true"
                aria-label={title || 'Dialog'}
                tabIndex={-1}
                className={cn(
                    'animate-modal relative z-10 max-h-[calc(100dvh-2rem)] w-full overflow-y-auto rounded-3xl border p-5 shadow-2xl theme-surface theme-border sm:p-7',
                    maxWidths[maxWidth] || maxWidths.md
                )}
            >
                {/* Header */}
                {(title || showCloseButton) && (
                    <div className="mb-5 flex items-start justify-between gap-4 border-b pb-5 theme-border">
                        <div>
                            {title && (
                                <h3 className="font-display text-xl font-extrabold tracking-tight theme-text">
                                    {title}
                                </h3>
                            )}
                            {description && (
                                <p className="mt-1 text-[13px] leading-relaxed theme-text-muted">
                                    {description}
                                </p>
                            )}
                        </div>
                        {showCloseButton && (
                            <button
                                type="button"
                                aria-label="Tutup"
                                onClick={onClose}
                                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl theme-text-muted theme-surface-hover transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        )}
                    </div>
                )}

                {/* Content */}
                <div>{children}</div>
            </div>
        </div>
    );
};
