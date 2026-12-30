import React, { useEffect } from 'react';
import {
    CalendarDays,
    CheckSquare,
    FileText,
    KeyRound,
    LayoutDashboard,
    LogOut,
    PieChart,
    PiggyBank,
    Plus,
    Sparkles,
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

export const Sidebar = ({ activePage, setActivePage, isMobileOpen, setIsMobileOpen, onQuickAction, user, onLogout, onChangePassword }) => {
    // Menu HP terbuka: kunci scroll latar dan tutup dengan Escape.
    useEffect(() => {
        if (!isMobileOpen) return undefined;
        document.body.style.overflow = 'hidden';
        const onKeyDown = (event) => {
            if (event.key === 'Escape') setIsMobileOpen(false);
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = 'unset';
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [isMobileOpen, setIsMobileOpen]);

    return (
    <>
        {isMobileOpen && (
            <button
                type="button"
                aria-label="Tutup menu"
                className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
                onClick={() => setIsMobileOpen(false)}
            />
        )}
        <aside
            className={cn(
                'theme-sidebar fixed inset-y-0 left-0 z-50 flex w-[min(272px,85vw)] flex-col justify-between border-r shadow-xl shadow-black/5 transition-transform duration-300 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 lg:shadow-none',
                isMobileOpen ? 'translate-x-0' : '-translate-x-full'
            )}
        >
            <div className="p-5">
                <div className="mb-8 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="logo-gradient flex h-11 w-11 items-center justify-center rounded-2xl">
                            <Sparkles size={20} />
                        </div>
                        <div>
                            <h1 className="font-display text-[19px] font-extrabold tracking-tight theme-text">Jurnal<span className="accent-text">Ku</span></h1>
                        </div>
                    </div>
                    <button type="button" aria-label="Tutup menu" onClick={() => setIsMobileOpen(false)} className="rounded-xl p-2 theme-text-muted theme-surface-hover lg:hidden">
                        <X size={18} />
                    </button>
                </div>

                <button
                    type="button"
                    onClick={() => onQuickAction(activePage === 'finance' ? 'transaction' : activePage === 'notes' ? 'note' : 'task')}
                    className="btn-primary w-full px-3.5 py-3 text-sm"
                >
                    <Plus size={17} strokeWidth={2.5} />
                    {activePage === 'finance' ? 'Tambah transaksi' : activePage === 'notes' ? 'Tulis catatan' : 'Tambah tugas'}
                </button>

                <nav aria-label="Menu utama" className="mt-6 space-y-1">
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
                                'flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition',
                                activePage === id
                                    ? 'nav-active'
                                    : 'theme-text-secondary theme-surface-hover'
                            )}
                        >
                            <Icon size={18} className={activePage === id ? '' : 'theme-text-muted'} />
                            {label}
                        </button>
                    ))}
                </nav>
            </div>

            <div className="border-t p-4 theme-border">
                <div className="flex items-center gap-3 rounded-2xl px-2 py-2">
                    <div className="avatar-gradient h-10 w-10 text-sm">{user?.name?.charAt(0)?.toUpperCase() || 'J'}</div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold theme-text">{user?.name}</p>
                        <p className="truncate text-xs theme-text-muted">{user?.email}</p>
                    </div>
                    <button type="button" onClick={() => { setIsMobileOpen(false); onChangePassword?.(); }} title="Ubah kata sandi" aria-label="Ubah kata sandi" className="rounded-xl p-2 theme-text-muted transition theme-surface-hover">
                        <KeyRound size={16} />
                    </button>
                    <button type="button" onClick={onLogout} title="Keluar dari akun" aria-label="Keluar dari akun" className="rounded-xl p-2 theme-text-muted transition hover:bg-rose-500/10 hover:text-rose-600">
                        <LogOut size={16} />
                    </button>
                </div>
            </div>
        </aside>
    </>
    );
};
