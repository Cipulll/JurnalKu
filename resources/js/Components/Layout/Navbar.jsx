import React from 'react';
import { CalendarDays, Menu, Plus } from 'lucide-react';
import { formatDate } from '../../Services/formatters';
import { ThemeSelector } from '../UI/ThemeSelector';

export const Navbar = ({ title, subtitle, onMenuClick, onQuickAction }) => (
    <header className="navbar sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label="Buka menu" onClick={onMenuClick} className="shrink-0 rounded-xl p-2 theme-text-muted theme-surface-hover lg:hidden">
                <Menu size={20} />
            </button>
            <div className="min-w-0">
                <h2 className="truncate font-display text-lg font-extrabold leading-tight tracking-tight theme-text">{title}</h2>
                {subtitle && <p className="hidden truncate text-xs theme-text-muted sm:block">{subtitle}</p>}
            </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <ThemeSelector />
            <div className="hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold theme-border theme-surface theme-text-secondary md:flex">
                <CalendarDays size={14} className="accent-text" />
                {formatDate(new Date(), { day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
            <button type="button" onClick={() => onQuickAction('task')} className="btn-primary px-3 py-2 text-xs">
                <Plus size={16} strokeWidth={2.5} />
                <span className="hidden sm:inline">Tambah</span>
            </button>
        </div>
    </header>
);
