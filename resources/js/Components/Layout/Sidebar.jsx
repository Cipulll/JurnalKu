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

const navigationItems = [
    { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'tasks', label: 'Tugas', icon: CheckSquare },
    { id: 'finance', label: 'Keuangan', icon: Wallet },
    { id: 'savings', label: 'Tabungan', icon: PiggyBank },
    { id: 'notes', label: 'Catatan', icon: FileText },
    { id: 'calendar', label: 'Kalender', icon: CalendarDays },
    { id: 'reports', label: 'Laporan', icon: PieChart },
];

export const Sidebar = ({ activePage, setActivePage, isMobileOpen, setIsMobileOpen, onQuickAction, user, onLogout }) => (
    <>
        {isMobileOpen && (
            <button
                type="button"
                aria-label="Tutup menu"
                className="fixed inset-0 z-40 bg-black/50 lg:hidden"
                onClick={() => setIsMobileOpen(false)}
            />
        )}
        <aside
            className={cn(
                'theme-sidebar fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col justify-between border-r transition-transform duration-300 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0',
                isMobileOpen ? 'translate-x-0' : '-translate-x-full'
            )}
        >
            <div className="p-5">
                <div className="mb-9 flex items-start justify-between">
                    <div>
                        <h1 className="font-display text-[22px] font-extrabold leading-none tracking-tight theme-text">JurnalKu<span className="theme-text-muted">.</span></h1>
                        <p className="mt-1.5 text-[11px] theme-text-muted">Tugas, uang, catatan.</p>
                    </div>
                    <button type="button" aria-label="Tutup menu" onClick={() => setIsMobileOpen(false)} className="-mr-2 flex h-10 w-10 items-center justify-center rounded-lg theme-text-muted theme-surface-hover lg:hidden">
                        <X size={18} />
                    </button>
                </div>

                <button
                    type="button"
                    onClick={() => onQuickAction('task')}
                    className="btn-primary w-full px-3.5 py-3 text-sm"
                >
                    <Plus size={17} strokeWidth={2.5} />
                    Tambah tugas
                </button>

                <p className="eyebrow mb-2 mt-8 px-3">Menu</p>
                <nav aria-label="Menu utama" className="space-y-0.5">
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
                                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                                activePage === id
                                    ? 'nav-active'
                                    : 'theme-text-secondary theme-surface-hover'
                            )}
                        >
                            <Icon size={17} strokeWidth={activePage === id ? 2.4 : 2} className={activePage === id ? '' : 'theme-text-muted'} />
                            {label}
                        </button>
                    ))}
                </nav>
            </div>

            <div className="border-t p-4 theme-border">
                <div className="flex items-center gap-3 px-1 py-1">
                    <div className="avatar-gradient h-10 w-10 text-sm">{user?.name?.charAt(0)?.toUpperCase() || 'J'}</div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold theme-text">{user?.name}</p>
                        <p className="truncate text-xs theme-text-muted">{user?.email}</p>
                    </div>
                    <button type="button" onClick={onLogout} title="Keluar dari akun" aria-label="Keluar dari akun" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg theme-text-muted transition hover:bg-rose-500/10 hover:text-rose-600">
                        <LogOut size={16} />
                    </button>
                </div>
            </div>
        </aside>
    </>
);
