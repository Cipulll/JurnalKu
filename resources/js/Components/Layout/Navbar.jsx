import React from 'react';
import { Menu } from 'lucide-react';
import { formatDate } from '../../Services/formatters';
import { ThemeSelector } from '../UI/ThemeSelector';

export const Navbar = ({ title, subtitle, onMenuClick }) => (
    <header className="navbar sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <div className="flex min-w-0 items-center gap-2">
            <button type="button" aria-label="Buka menu" onClick={onMenuClick} className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg theme-text-muted theme-surface-hover lg:hidden">
                <Menu size={20} />
            </button>
            <div className="flex min-w-0 items-baseline gap-3">
                <h2 className="truncate font-display text-[15px] font-extrabold leading-tight tracking-tight theme-text">{title}</h2>
                {subtitle && <p className="hidden truncate text-xs theme-text-muted lg:block">{subtitle}</p>}
            </div>
        </div>
        <div className="flex shrink-0 items-center gap-4">
            <p className="tnum hidden text-xs font-semibold theme-text-muted md:block">
                {formatDate(new Date(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
            <ThemeSelector />
        </div>
    </header>
);
