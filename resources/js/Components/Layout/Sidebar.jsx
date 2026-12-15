import React from 'react';
import {
    CalendarDays,
    CheckSquare,
    FileText,
    LayoutDashboard,
    LogOut,
    PieChart,
    PiggyBank,
    Plus,
    Wallet,
    X,
} from 'lucide-react';
import { cn } from '../../Services/formatters';
import { ThemeSelector } from '../UI/ThemeSelector';

const navigationItems = [
    { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'tasks', label: 'Tugas', icon: CheckSquare },
    { id: 'finance', label: 'Keuangan', icon: Wallet },
    { id: 'savings', label: 'Tabungan', icon: PiggyBank },
    { id: 'notes', label: 'Catatan', icon: FileText },
    { id: 'calendar', label: 'Kalender', icon: CalendarDays },
    { id: 'reports', label: 'Laporan', icon: PieChart },
];

// Sidebar ramping & tenang ala dokumen: nama aplikasi kecil di atas,
// menu sebagai baris teks polos, tema + pengguna di bawah.
export const Sidebar = ({ activePage, setActivePage, isMobileOpen, setIsMobileOpen, onQuickAction, user, onLogout }) => (
    <>
        {isMobileOpen && (
            <button
                type="button"
                aria-label="Tutup menu"
                className="fixed inset-0 z-40 bg-black/40 lg:hidden"
                onClick={() => setIsMobileOpen(false)}
            />
        )}
        <aside
            className={cn(
                'theme-sidebar fixed inset-y-0 left-0 z-50 flex w-[240px] flex-col border-r transition-transform duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0',
                isMobileOpen ? 'translate-x-0' : '-translate-x-full'
            )}
        >
            <div className="flex items-center gap-2.5 px-4 pb-2 pt-4">
                <span aria-hidden="true" className="logo-gradient flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[5px] text-[12px] font-bold">J</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold theme-text">JurnalKu</span>
                <button type="button" aria-label="Tutup menu" onClick={() => setIsMobileOpen(false)} className="-mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md theme-text-muted theme-surface-hover lg:hidden">
                    <X size={17} />
                </button>
            </div>

            <div className="px-2.5 pt-2">
                <button
                    type="button"
                    onClick={() => { onQuickAction('task'); setIsMobileOpen(false); }}
                    className="flex w-full items-center gap-2.5 rounded-md px-2 py-[7px] text-sm font-medium theme-text-secondary transition theme-surface-hover hover:text-[var(--text-primary)]"
                >
                    <Plus size={16} className="theme-text-muted" />
                    Tugas baru
                </button>
            </div>

            <nav aria-label="Menu utama" className="mt-5 flex-1 overflow-y-auto px-2.5">
                <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-[0.08em] theme-text-muted">Menu</p>
                <div className="space-y-px">
                    {navigationItems.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            aria-current={activePage === id ? 'page' : undefined}
                            onClick={() => {
                                setActivePage(id);
                                setIsMobileOpen(false);
                            }}
                            className={cn(
                                'flex min-h-[36px] w-full items-center gap-2.5 rounded-md px-2 py-[7px] text-left text-sm transition',
                                activePage === id
                                    ? 'nav-active'
                                    : 'font-medium theme-text-secondary theme-surface-hover'
                            )}
                        >
                            <Icon size={16} strokeWidth={2} className={activePage === id ? '' : 'theme-text-muted'} />
                            {label}
                        </button>
                    ))}
                </div>
            </nav>

            <div className="space-y-3 px-3.5 pb-4 pt-3">
                <ThemeSelector />
                <div className="flex items-center gap-2.5 px-0.5">
                    <div className="avatar-gradient h-6 w-6 shrink-0 text-[11px]">{user?.name?.charAt(0)?.toUpperCase() || 'J'}</div>
                    <div className="min-w-0 flex-1 leading-tight">
                        <p className="truncate text-[13px] font-medium theme-text">{user?.name}</p>
                        <p className="truncate text-[11.5px] theme-text-muted">{user?.email}</p>
                    </div>
                    <button type="button" onClick={onLogout} title="Keluar dari akun" aria-label="Keluar dari akun" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md theme-text-muted transition theme-surface-hover hover:text-[var(--expense)]">
                        <LogOut size={15} />
                    </button>
                </div>
            </div>
        </aside>
    </>
);
