import React, { useEffect } from 'react';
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
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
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
                className="animate-backdrop fixed inset-0 bg-black/40 transition-opacity"
                onClick={onClose}
            />

            {/* Modal Box */}
            <div
                className={cn(
                    'animate-modal relative z-10 w-full rounded-xl border p-6 shadow-[0_16px_48px_rgba(15,15,15,0.16)] theme-surface theme-border sm:p-7',
                    maxWidths[maxWidth] || maxWidths.md
                )}
            >
                {/* Header */}
                {(title || showCloseButton) && (
                    <div className="mb-5 flex items-start justify-between gap-4">
                        <div>
                            {title && (
                                <h3 className="font-display text-lg font-bold tracking-tight theme-text">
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
                                className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-md theme-text-muted theme-surface-hover transition-colors"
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
