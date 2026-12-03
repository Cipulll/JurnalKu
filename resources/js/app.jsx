import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    ArrowDownLeft,
    ArrowRight,
    ArrowUpRight,
    BookOpen,
    CheckCircle2,
    Circle,
    Clock3,
    Pencil,
    Plus,
    Sparkles,
    Trash2,
    Wallet,
} from 'lucide-react';
import { Sidebar } from './Components/Layout/Sidebar';
import { Navbar } from './Components/Layout/Navbar';
import { AuthPage } from './Components/UI/AuthPage';
import { Modal } from './Components/UI/Modal';
import { ThemeProvider } from './Contexts/ThemeContext';
import { api } from './Services/api';
import { formatDate, formatRupiah } from './Services/formatters';
import '../css/app.css';

const today = new Date();
const dateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};
const monthKey = (date) => date.slice(0, 7);
const currentMonth = monthKey(dateKey(today));
const monthLabel = (key) => {
    const [year, month] = key.split('-').map(Number);
    return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1));
};
const incomeCategories = ['Gaji', 'Freelance', 'Investasi', 'Lainnya'];
const expenseCategories = ['Makanan', 'Belanja', 'Transportasi', 'Tagihan', 'Lainnya'];

function App() {
    const [user, setUser] = useState(null);
    const [activePage, setActivePage] = useState('dashboard');
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const [modalAction, setModalAction] = useState(null);
    const [editingItem, setEditingItem] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [tasks, setTasks] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [notes, setNotes] = useState([]);
    const [budgets, setBudgets] = useState([]);
    const [isBootstrapping, setIsBootstrapping] = useState(true);
    const [bootstrapError, setBootstrapError] = useState('');
    const [requestError, setRequestError] = useState('');
    const [formError, setFormError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [form, setForm] = useState({ title: '', body: '', amount: '', date: dateKey(today), category: 'Makanan', type: 'expense' });

    const applyBootstrap = (data) => {
        setUser(data.user);
        setTasks(data.tasks);
        setTransactions(data.transactions);
        setNotes(data.notes);
        setBudgets(data.budgets || []);
    };

    const loadBootstrap = async () => {
        applyBootstrap(await api.bootstrap());
        setBootstrapError('');
        setRequestError('');
    };

    useEffect(() => {
        let isCurrent = true;
        api.bootstrap()
            .then((data) => {
                if (isCurrent) applyBootstrap(data);
            })
            .catch((error) => {
                if (isCurrent && error.status !== 401) setBootstrapError(error.message);
            })
            .finally(() => {
                if (isCurrent) setIsBootstrapping(false);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    const monthTransactions = transactions.filter((item) => monthKey(item.date) === currentMonth);
    const income = monthTransactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
    const expenses = monthTransactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
    const pendingTasks = tasks.filter((task) => !task.done);
    const pageInfo = {
        dashboard: ['Ringkasan', 'Satu tempat untuk melihat hal-hal pentingmu.'],
        tasks: ['Daftar Tugas', 'Langkah kecil hari ini, kemajuan besar nanti.'],
        finance: ['Catatan Keuangan', 'Kenali ke mana uangmu pergi dan datang.'],
        notes: ['Catatan & Jurnal', 'Simpan pikiran, ide, dan momen berharga.'],
        reports: ['Laporan Bulanan', 'Lihat perjalanan keuanganmu bulan ini.'],
    };

    const closeActionModal = () => {
        setModalAction(null);
        setEditingItem(null);
    };

    const openAction = (action) => {
        setEditingItem(null);
        setForm({ title: '', body: '', amount: '', date: dateKey(today), category: 'Makanan', type: 'expense' });
        setFormError('');
        setModalAction(action);
    };

    const openEdit = (kind, item) => {
        setFormError('');
        if (kind === 'task') {
            setForm({ title: item.title, body: '', amount: '', date: item.dueDate || dateKey(today), category: 'Makanan', type: 'expense' });
        } else if (kind === 'transaction') {
            setForm({ title: item.title, body: '', amount: String(item.amount), date: item.date, category: item.category, type: item.type });
        } else {
            setForm({ title: item.title, body: item.body, amount: '', date: item.date, category: 'Makanan', type: 'expense' });
        }
        setEditingItem({ kind, id: item.id });
        setModalAction(kind);
    };

    const saveAction = async (event) => {
        event.preventDefault();
        setFormError('');
        setIsSaving(true);

        try {
            if (modalAction === 'task') {
                if (editingItem) {
                    const updated = await api.updateTask(editingItem.id, { title: form.title.trim(), date: form.date });
                    setTasks((items) => items.map((item) => item.id === editingItem.id ? updated : item));
                } else {
                    const task = await api.createTask({ title: form.title.trim(), date: form.date });
                    setTasks((items) => [task, ...items]);
                }
            } else if (modalAction === 'transaction') {
                const payload = {
                    title: form.title.trim(),
                    category: form.category,
                    amount: Number(form.amount),
                    type: form.type,
                    date: form.date,
                };
                if (editingItem) {
                    const updated = await api.updateTransaction(editingItem.id, payload);
                    setTransactions((items) => items.map((item) => item.id === editingItem.id ? updated : item));
                } else {
                    const transaction = await api.createTransaction(payload);
                    setTransactions((items) => [transaction, ...items]);
                }
            } else if (modalAction === 'note') {
                if (editingItem) {
                    const updated = await api.updateNote(editingItem.id, {
                        title: form.title.trim(),
                        body: form.body.trim(),
                        date: form.date,
                    });
                    setNotes((items) => items.map((item) => item.id === editingItem.id ? updated : item));
                } else {
                    const note = await api.createNote({
                        title: form.title.trim(),
                        body: form.body.trim(),
                        date: form.date,
                    });
                    setNotes((items) => [note, ...items]);
                }
            } else {
                throw new Error('Jenis catatan tidak dikenali.');
            }

            closeActionModal();
        } catch (error) {
            setFormError(Object.values(error.errors || {}).flat()[0] || error.message);
        } finally {
            setIsSaving(false);
        }
    };

    const toggleTask = async (id) => {
        try {
            const task = tasks.find((item) => item.id === id);
            if (!task) throw new Error('Tugas tidak ditemukan.');
            const updated = await api.updateTask(id, { done: !task.done });
            setTasks((items) => items.map((item) => item.id === id ? updated : item));
            setRequestError('');
        } catch (error) {
            setRequestError(error.message);
        }
    };

    const requestDeleteTask = (id) => {
        const task = tasks.find((item) => item.id === id);
        setDeleteTarget({ kind: 'task', id, title: task?.title || 'tugas ini' });
    };

    const requestDeleteTransaction = (id) => {
        const item = transactions.find((entry) => entry.id === id);
        setDeleteTarget({ kind: 'transaction', id, title: item?.title || 'transaksi ini' });
    };

    const requestDeleteNote = (id) => {
        const note = notes.find((entry) => entry.id === id);
        setDeleteTarget({ kind: 'note', id, title: note?.title || 'catatan ini' });
    };

    const requestClearDone = () => {
        const count = tasks.filter((task) => task.done).length;
        if (count > 0) setDeleteTarget({ kind: 'doneTasks', count });
    };

    const saveBudget = async (category, amount) => {
        const saved = await api.saveBudget({ category, month: currentMonth, amount: Number(amount) });
        setBudgets((items) => {
            const exists = items.some((item) => item.id === saved.id);
            return exists
                ? items.map((item) => item.id === saved.id ? saved : item)
                : [...items, saved];
        });
        setRequestError('');
    };

    const requestDeleteBudget = (id, category) => {
        setDeleteTarget({ kind: 'budget', id, title: `anggaran ${category}` });
    };

    const performDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            if (deleteTarget.kind === 'task') {
                await api.deleteTask(deleteTarget.id);
                setTasks((items) => items.filter((task) => task.id !== deleteTarget.id));
            } else if (deleteTarget.kind === 'transaction') {
                await api.deleteTransaction(deleteTarget.id);
                setTransactions((items) => items.filter((item) => item.id !== deleteTarget.id));
            } else if (deleteTarget.kind === 'note') {
                await api.deleteNote(deleteTarget.id);
                setNotes((items) => items.filter((note) => note.id !== deleteTarget.id));
            } else if (deleteTarget.kind === 'budget') {
                await api.deleteBudget(deleteTarget.id);
                setBudgets((items) => items.filter((item) => item.id !== deleteTarget.id));
            } else if (deleteTarget.kind === 'doneTasks') {
                const doneIds = tasks.filter((task) => task.done).map((task) => task.id);
                await Promise.all(doneIds.map((id) => api.deleteTask(id)));
                setTasks((items) => items.filter((task) => !task.done));
            }
            setDeleteTarget(null);
            setRequestError('');
        } catch (error) {
            setRequestError(error.message);
        } finally {
            setIsDeleting(false);
        }
    };

    const deleteTitle = !deleteTarget ? '' : deleteTarget.kind === 'doneTasks'
        ? 'Hapus tugas yang selesai?'
        : deleteTarget.kind === 'task'
            ? 'Hapus tugas ini?'
            : deleteTarget.kind === 'transaction'
                ? 'Hapus transaksi ini?'
                : deleteTarget.kind === 'budget'
                    ? 'Hapus anggaran ini?'
                    : 'Hapus catatan ini?';
    const deleteDescription = !deleteTarget ? '' : deleteTarget.kind === 'doneTasks'
        ? `${deleteTarget.count} tugas yang sudah selesai akan dihapus secara permanen.`
        : `"${deleteTarget.title}" akan dihapus secara permanen dan tidak bisa dikembalikan.`;

    const logout = async () => {
        try {
            await api.logout();
            setUser(null);
            setTasks([]);
            setTransactions([]);
            setNotes([]);
            setBudgets([]);
            setActivePage('dashboard');
        } catch (error) {
            setRequestError(error.message);
        }
    };

    const quickAction = (action) => openAction(action);
    const titles = pageInfo[activePage] || pageInfo.dashboard;

    if (isBootstrapping) {
        return <div className="auth-loading"><Sparkles size={24} className="accent-text" />Memuat JurnalKu...</div>;
    }

    if (bootstrapError) {
        return (
            <div className="auth-loading">
                <p role="alert">{bootstrapError}</p>
                <button type="button" onClick={() => { setIsBootstrapping(true); loadBootstrap().catch((error) => setBootstrapError(error.message)).finally(() => setIsBootstrapping(false)); }} className="auth-retry">Coba lagi</button>
            </div>
        );
    }

    if (!user) {
        return <AuthPage onAuthenticated={loadBootstrap} />;
    }

    return (
        <div className="min-h-screen theme-app">
            <div className="mx-auto flex min-h-screen max-w-[1600px]">
                <Sidebar
                    activePage={activePage}
                    setActivePage={setActivePage}
                    isMobileOpen={isMobileOpen}
                    setIsMobileOpen={setIsMobileOpen}
                    onQuickAction={quickAction}
                    user={user}
                    onLogout={logout}
                />
                <div className="min-w-0 flex-1">
                    <Navbar title={titles[0]} subtitle={titles[1]} onMenuClick={() => setIsMobileOpen(true)} onQuickAction={quickAction} />
                    <main className="mx-auto max-w-7xl p-4 sm:p-7 lg:p-9">
                        {requestError && <div role="alert" className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-500/10 px-4 py-3 text-sm text-rose-800 dark:text-rose-200"><span>{requestError}</span><button type="button" aria-label="Tutup pesan" onClick={() => setRequestError('')}><span aria-hidden="true">×</span></button></div>}
                        <div key={activePage} className="animate-fade-up">
                        {activePage === 'dashboard' && (
                            <Dashboard
                                income={income}
                                expenses={expenses}
                                pendingTasks={pendingTasks}
                                tasks={tasks}
                                transactions={transactions}
                                setActivePage={setActivePage}
                                onQuickAction={quickAction}
                                toggleTask={toggleTask}
                                onEdit={openEdit}
                            />
                        )}
                        {activePage === 'tasks' && <TasksPage tasks={tasks} onToggle={toggleTask} onRemove={requestDeleteTask} onEdit={openEdit} onAdd={() => quickAction('task')} onClearDone={requestClearDone} />}
                        {activePage === 'finance' && <FinancePage transactions={transactions} budgets={budgets} onRemove={requestDeleteTransaction} onEdit={openEdit} onAdd={() => quickAction('transaction')} onSaveBudget={saveBudget} onRequestDeleteBudget={requestDeleteBudget} />}
                        {activePage === 'notes' && <NotesPage notes={notes} onRemove={requestDeleteNote} onEdit={openEdit} onAdd={() => quickAction('note')} />}
                        {activePage === 'reports' && <ReportsPage transactions={transactions} />}
                        </div>
                    </main>
                </div>
            </div>

            <Modal
                isOpen={Boolean(modalAction)}
                onClose={closeActionModal}
                title={actionTitle(modalAction, Boolean(editingItem))}
                description={actionDescription(modalAction, Boolean(editingItem))}
            >
                <form onSubmit={saveAction} className="space-y-4">
                    {modalAction === 'transaction' && (
                        <div className="grid grid-cols-2 gap-1 rounded-xl border p-1 theme-border" role="group" aria-label="Jenis transaksi">
                            <button type="button" onClick={() => setForm({ ...form, type: 'income', category: 'Gaji' })} className={`rounded-lg px-3 py-2 text-sm font-bold transition ${form.type === 'income' ? 'accent-bg-soft accent-ink' : 'theme-text-muted'}`}>Pemasukan</button>
                            <button type="button" onClick={() => setForm({ ...form, type: 'expense', category: 'Makanan' })} className={`rounded-lg px-3 py-2 text-sm font-bold transition ${form.type === 'expense' ? 'accent-bg-soft accent-ink' : 'theme-text-muted'}`}>Pengeluaran</button>
                        </div>
                    )}
                    <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                        {modalAction === 'note' ? 'Judul catatan' : modalAction === 'task' ? 'Nama tugas' : 'Nama transaksi'}
                        <input
                            autoFocus
                            required
                            value={form.title}
                            onChange={(event) => setForm({ ...form, title: event.target.value })}
                            placeholder={modalAction === 'task' ? 'Contoh: Olahraga 20 menit' : modalAction === 'note' ? 'Apa yang ingin kamu ingat?' : 'Contoh: Makan siang'}
                            className="field px-3.5 py-3 text-sm font-normal"
                        />
                    </label>
                    {modalAction === 'transaction' && (
                        <div className="grid grid-cols-2 gap-3">
                            <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                                Jumlah (Rp)
                                <input type="number" min="1" required value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0" className="field px-3.5 py-3 text-sm font-normal" />
                            </label>
                            <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                                Kategori
                                <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="field px-3 py-3 text-sm font-normal">
                                    {(form.type === 'income' ? incomeCategories : expenseCategories).map((category) => <option key={category}>{category}</option>)}
                                </select>
                            </label>
                        </div>
                    )}
                    {modalAction === 'note' && (
                        <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                            Isi catatan
                            <textarea required rows="4" value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} placeholder="Tulis dengan bebas..." className="field resize-y px-3.5 py-3 text-sm font-normal" />
                        </label>
                    )}
                    {modalAction !== 'note' && (
                        <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                            Tanggal
                            <input type="date" required value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} className="field px-3.5 py-3 text-sm font-normal" />
                        </label>
                    )}
                    {formError && <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{formError}</p>}
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" disabled={isSaving} onClick={closeActionModal} className="btn-ghost px-4 py-2.5 text-sm">Batal</button>
                        <button type="submit" disabled={isSaving} className="btn-primary px-5 py-2.5 text-sm">{isSaving ? 'Menyimpan...' : editingItem ? 'Simpan perubahan' : 'Simpan'}</button>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                title={deleteTitle}
                description={deleteDescription}
                maxWidth="sm"
            >
                <div className="flex justify-end gap-2">
                    <button type="button" disabled={isDeleting} onClick={() => setDeleteTarget(null)} className="btn-ghost px-4 py-2.5 text-sm">Batal</button>
                    <button type="button" disabled={isDeleting} onClick={performDelete} className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700 active:scale-[0.98] disabled:opacity-60">{isDeleting ? 'Menghapus...' : 'Hapus'}</button>
                </div>
            </Modal>
        </div>
    );
}

function actionTitle(action, isEditing) {
    if (isEditing) {
        return ({ task: 'Ubah tugas', transaction: 'Ubah transaksi', note: 'Ubah catatan' })[action] || 'Ubah catatan';
    }
    return ({ task: 'Tambah tugas', transaction: 'Tambah transaksi', note: 'Tulis catatan' })[action] || 'Tambah catatan';
}
function actionDescription(action, isEditing) {
    if (isEditing) {
        return ({ task: 'Perbarui tugasmu.', transaction: 'Perbarui detail transaksi.', note: 'Perbarui catatanmu.' })[action] || 'Perbarui catatan.';
    }
    return ({ task: 'Tentukan satu hal kecil yang ingin kamu selesaikan.', transaction: 'Catat uang yang masuk atau keluar.', note: 'Tuangkan ide atau ceritamu di sini.' })[action] || 'Catat hal baru.';
}

function SectionHeading({ title, helper, action, onAction }) {
    return (
        <div className="mb-5 flex items-end justify-between gap-3">
            <div>
                <h3 className="font-display text-lg font-extrabold tracking-tight theme-text">{title}</h3>
                {helper && <p className="mt-0.5 text-xs theme-text-muted">{helper}</p>}
            </div>
            {action && <button type="button" onClick={onAction} className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold accent-text transition hover:opacity-80">{action}<ArrowRight size={14} /></button>}
        </div>
    );
}

function StatCard({ label, value, icon: Icon, tone, helper }) {
    return (
        <div className="card relative overflow-hidden p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-semibold leading-snug theme-text-secondary">{label}</p>
                <div className={`icon-chip h-11 w-11 ${tone}`}><Icon size={19} /></div>
            </div>
            <p className="mt-3 font-display text-[26px] font-extrabold leading-none tracking-tight theme-text sm:text-[28px]">{value}</p>
            <p className="mt-2 text-xs leading-relaxed theme-text-muted">{helper}</p>
        </div>
    );
}

function Dashboard({ income, expenses, pendingTasks, tasks, transactions, setActivePage, onQuickAction, toggleTask, onEdit }) {
    const greeting = today.getHours() < 11 ? 'Selamat pagi' : today.getHours() < 15 ? 'Selamat siang' : today.getHours() < 18 ? 'Selamat sore' : 'Selamat malam';

    return (
        <div className="space-y-8">
            <section>
                <h1 className="font-display text-2xl font-extrabold tracking-tight theme-text sm:text-[28px]">{greeting}</h1>
                <p className="mt-1.5 text-sm leading-relaxed theme-text-muted">{formatDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Pelan-pelan saja, pilih satu hal untuk dimulai hari ini.</p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                    <button type="button" onClick={() => onQuickAction('task')} className="btn-primary px-4 py-2.5 text-sm"><Plus size={16} strokeWidth={2.5} /> Tambah tugas</button>
                    <button type="button" onClick={() => onQuickAction('transaction')} className="btn-ghost px-4 py-2.5 text-sm"><Wallet size={16} /> Catat transaksi</button>
                </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-3">
                <StatCard label="Pemasukan bulan ini" value={formatRupiah(income)} icon={ArrowDownLeft} tone="chip-emerald" helper="Uang yang berhasil kamu kumpulkan" />
                <StatCard label="Pengeluaran bulan ini" value={formatRupiah(expenses)} icon={ArrowUpRight} tone="chip-rose" helper="Tetap sadar, tanpa perlu menghakimi" />
                <StatCard label="Sisa dana" value={formatRupiah(income - expenses)} icon={Wallet} tone="chip-accent" helper="Pemasukan dikurangi pengeluaran" />
            </section>

            <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
                <div className="card p-5 sm:p-6">
                    <SectionHeading title="Fokus hari ini" helper={`${pendingTasks.length} tugas tertunda`} action="Semua tugas" onAction={() => setActivePage('tasks')} />
                    <div className="space-y-1">
                        {tasks.slice(0, 4).map((task) => (
                            <TaskRow key={task.id} task={task} onToggle={toggleTask} onEdit={onEdit} />
                        ))}
                        {tasks.length === 0 && <EmptyState icon={CheckCircle2} text="Belum ada tugas. Mulai dari satu hal kecil." />}
                    </div>
                </div>
                <div className="card p-5 sm:p-6">
                    <SectionHeading title="Transaksi terakhir" action="Lihat semua" onAction={() => setActivePage('finance')} />
                    <div className="space-y-1">
                        {transactions.slice(0, 5).map((item) => <TransactionRow key={item.id} item={item} onEdit={onEdit} />)}
                        {transactions.length === 0 && <EmptyState icon={Wallet} text="Belum ada transaksi yang dicatat." />}
                    </div>
                </div>
            </section>
        </div>
    );
}

function TaskRow({ task, onToggle, onRemove, onEdit }) {
    return (
        <div className="group flex items-center gap-3 rounded-2xl px-2.5 py-3 transition theme-surface-hover">
            <button type="button" aria-label={task.done ? 'Tandai belum selesai' : 'Tandai selesai'} onClick={() => onToggle(task.id)} className={`shrink-0 rounded-full transition ${task.done ? 'text-emerald-500' : 'theme-text-muted'}`}>
                {task.done ? <CheckCircle2 size={21} /> : <Circle size={21} />}
            </button>
            <span className={`min-w-0 flex-1 text-sm ${task.done ? 'text-slate-400 line-through dark:text-slate-500' : 'font-medium theme-text'}`}>{task.title}</span>
            <span className="hidden shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold theme-text-muted accent-bg-soft sm:block">{!task.dueDate ? 'Tanpa tenggat' : task.dueDate === dateKey(today) ? 'Hari ini' : formatDate(task.dueDate, { day: 'numeric', month: 'short' })}</span>
            {onEdit && <button type="button" aria-label={`Ubah ${task.title}`} onClick={() => onEdit('task', task)} className="rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-emerald-500/10 hover:text-emerald-600 focus-visible:opacity-100 group-hover:opacity-100"><Pencil size={15} /></button>}
            {onRemove && <button type="button" aria-label={`Hapus ${task.title}`} onClick={() => onRemove(task.id)} className="rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-rose-500/10 hover:text-rose-500 focus-visible:opacity-100 group-hover:opacity-100"><Trash2 size={15} /></button>}
        </div>
    );
}

function TransactionRow({ item, onRemove, onEdit }) {
    const isIncome = item.type === 'income';
    return (
        <div className="group flex items-center gap-3 rounded-2xl px-1 py-2 transition theme-surface-hover">
            <div className={`icon-chip h-10 w-10 ${isIncome ? 'chip-emerald' : 'chip-rose'}`}>
                {isIncome ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}
            </div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold theme-text">{item.title}</p><p className="mt-0.5 text-xs theme-text-muted">{item.category} · {formatDate(item.date, { day: 'numeric', month: 'short' })}</p></div>
            <span className={`whitespace-nowrap font-display text-sm font-extrabold tracking-tight ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'theme-text'}`}>{isIncome ? '+' : '−'}{formatRupiah(item.amount)}</span>
            {onEdit && <button type="button" aria-label={`Ubah ${item.title}`} onClick={() => onEdit('transaction', item)} className="rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-emerald-500/10 hover:text-emerald-600 focus-visible:opacity-100 group-hover:opacity-100"><Pencil size={15} /></button>}
            {onRemove && <button type="button" aria-label={`Hapus ${item.title}`} onClick={() => onRemove(item.id)} className="rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-rose-500/10 hover:text-rose-500 focus-visible:opacity-100 group-hover:opacity-100"><Trash2 size={15} /></button>}
        </div>
    );
}

function EmptyState({ icon: Icon, text }) {
    return <div className="flex flex-col items-center justify-center py-9 text-center"><Icon size={24} className="mb-2 theme-text-muted" /><p className="max-w-xs text-sm theme-text-muted">{text}</p></div>;
}

function PageIntro({ title, text, action, onAction }) {
    return <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-display text-[26px] font-extrabold tracking-tight theme-text sm:text-3xl">{title}</h1><p className="mt-1.5 max-w-lg text-sm leading-relaxed theme-text-muted">{text}</p></div>{action && <button type="button" onClick={onAction} className="btn-primary px-4 py-2.5 text-sm"><Plus size={16} strokeWidth={2.5} />{action}</button>}</div>;
}

function TasksPage({ tasks, onToggle, onRemove, onEdit, onAdd, onClearDone }) {
    const open = tasks.filter((task) => !task.done);
    const done = tasks.filter((task) => task.done);
    return (
        <div>
            <PageIntro title="Daftar tugas" text="Kamu tidak harus menyelesaikan semuanya sekaligus." action="Tambah tugas" onAction={onAdd} />
            <div className="grid gap-6 lg:grid-cols-2">
                <section className="card p-5 sm:p-6">
                    <div className="mb-3 flex items-center justify-between"><h2 className="font-display font-extrabold tracking-tight theme-text">Perlu dikerjakan</h2><span className="rounded-full px-2.5 py-1 text-xs font-bold accent-bg-soft accent-ink">{open.length}</span></div>
                    {open.length ? open.map((task) => <TaskRow key={task.id} task={task} onToggle={onToggle} onRemove={onRemove} onEdit={onEdit} />) : <EmptyState icon={CheckCircle2} text="Semua beres untuk sekarang. Nikmati jedanya." />}
                </section>
                <section className="card p-5 sm:p-6">
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <h2 className="font-display font-extrabold tracking-tight theme-text">Selesai</h2>
                        <div className="flex items-center gap-2">
                            {done.length > 0 && <button type="button" onClick={onClearDone} className="rounded-lg px-2 py-1 text-xs font-bold text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400">Hapus yang selesai</button>}
                            <span className="rounded-full px-2.5 py-1 text-xs font-bold accent-bg-soft accent-ink">{done.length}</span>
                        </div>
                    </div>
                    {done.length ? done.map((task) => <TaskRow key={task.id} task={task} onToggle={onToggle} onRemove={onRemove} onEdit={onEdit} />) : <EmptyState icon={CheckCircle2} text="Tugas yang tuntas akan muncul di sini." />}
                </section>
            </div>
        </div>
    );
}

function FinancePage({ transactions, budgets, onRemove, onEdit, onAdd, onSaveBudget, onRequestDeleteBudget }) {
    const [typeFilter, setTypeFilter] = useState('all');
    const [monthFilter, setMonthFilter] = useState(currentMonth);
    const [query, setQuery] = useState('');
    const monthOptions = useMemo(() => [...new Set(transactions.map((item) => monthKey(item.date)))].sort().reverse(), [transactions]);
    const filtered = transactions.filter((item) => {
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        if (monthFilter !== 'all' && monthKey(item.date) !== monthFilter) return false;
        if (query.trim() && !item.title.toLowerCase().includes(query.trim().toLowerCase())) return false;
        return true;
    });
    const totalIncome = filtered.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
    const totalExpenses = filtered.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
    const periodLabel = monthFilter === 'all' ? 'Semua bulan' : monthLabel(monthFilter);
    const typeLabel = typeFilter === 'income' ? ' · Pemasukan' : typeFilter === 'expense' ? ' · Pengeluaran' : '';
    const filterHelper = `${periodLabel}${typeLabel}`;
    return (
        <div>
            <PageIntro title="Catatan keuangan" text="Mencatat bukan berarti membatasi—ini cara memahami kebiasaanmu." action="Tambah transaksi" onAction={onAdd} />
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <StatCard label="Pemasukan periode ini" value={formatRupiah(totalIncome)} icon={ArrowDownLeft} tone="chip-emerald" helper={filterHelper} />
                <StatCard label="Pengeluaran periode ini" value={formatRupiah(totalExpenses)} icon={ArrowUpRight} tone="chip-rose" helper={filterHelper} />
                <StatCard label="Sisa dana periode ini" value={formatRupiah(totalIncome - totalExpenses)} icon={Wallet} tone="chip-accent" helper={filterHelper} />
            </div>
            <BudgetSection transactions={transactions} budgets={budgets} onSave={onSaveBudget} onRequestDelete={onRequestDeleteBudget} />
            <div className="card p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-display font-extrabold tracking-tight theme-text">Semua transaksi</h2><span className="rounded-full px-2.5 py-1 text-xs font-bold accent-bg-soft accent-ink">{filtered.length}</span></div>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                    <div className="flex rounded-xl border p-1 theme-border" role="group" aria-label="Filter jenis transaksi">
                        {[['all', 'Semua'], ['income', 'Masuk'], ['expense', 'Keluar']].map(([value, label]) => (
                            <button key={value} type="button" onClick={() => setTypeFilter(value)} className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${typeFilter === value ? 'accent-bg-soft accent-ink' : 'theme-text-muted theme-surface-hover'}`}>{label}</button>
                        ))}
                    </div>
                    <select value={monthFilter} onChange={(event) => setMonthFilter(event.target.value)} aria-label="Filter bulan" className="field field-auto px-3 py-2 text-sm font-normal">
                        <option value="all">Semua bulan</option>
                        {monthOptions.map((key) => <option key={key} value={key}>{monthLabel(key)}</option>)}
                    </select>
                    <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari judul transaksi..." aria-label="Cari transaksi" className="field field-flex px-3 py-2 text-sm font-normal" />
                </div>
                {filtered.length ? <div className="divide-y theme-border">{filtered.map((item) => <TransactionRow key={item.id} item={item} onRemove={onRemove} onEdit={onEdit} />)}</div> : <EmptyState icon={Wallet} text={transactions.length ? 'Tidak ada transaksi yang cocok dengan filter.' : 'Belum ada transaksi. Catatan pertamamu bisa dimulai sekarang.'} />}
            </div>
        </div>
    );
}

function BudgetSection({ transactions, budgets, onSave, onRequestDelete }) {
    const [editingCategory, setEditingCategory] = useState(null);
    const [amount, setAmount] = useState('');
    const [error, setError] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const spentByCategory = useMemo(() => {
        const totals = {};
        transactions.forEach((item) => {
            if (item.type === 'expense' && monthKey(item.date) === currentMonth) {
                totals[item.category] = (totals[item.category] || 0) + item.amount;
            }
        });
        return totals;
    }, [transactions]);

    const budgetFor = (category) => budgets.find((item) => item.category === category && item.month === currentMonth);
    const totalBudget = expenseCategories.reduce((sum, category) => sum + (budgetFor(category)?.amount || 0), 0);
    const totalSpent = expenseCategories.reduce((sum, category) => sum + (spentByCategory[category] || 0), 0);
    const totalPercent = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

    const openBudget = (category) => {
        const existing = budgetFor(category);
        setAmount(existing ? String(existing.amount) : '');
        setError('');
        setEditingCategory(category);
    };

    const saveBudget = async (event) => {
        event.preventDefault();
        setError('');
        setIsSaving(true);
        try {
            await onSave(editingCategory, amount);
            setEditingCategory(null);
        } catch (err) {
            setError(Object.values(err.errors || {}).flat()[0] || err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const progressTone = (percent) => percent >= 100 ? 'bg-rose-500' : percent >= 80 ? 'bg-amber-400' : 'bg-emerald-500';

    return (
        <section className="card mb-6 p-5 sm:p-6">
            <div className="mb-4">
                <h2 className="font-display font-extrabold tracking-tight theme-text">Anggaran bulan ini</h2>
                <p className="mt-1 text-xs theme-text-muted">{monthLabel(currentMonth)} · Selalu mengikuti bulan berjalan, tidak mengikuti filter di bawah.</p>
            </div>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 rounded-2xl accent-bg-soft p-4">
                <div>
                    <p className="text-xs font-semibold theme-text-secondary">Total terpakai dari total anggaran</p>
                    <p className="mt-1 font-display text-xl font-extrabold tracking-tight theme-text">{formatRupiah(totalSpent)} <span className="text-sm font-bold theme-text-muted">dari {formatRupiah(totalBudget)}</span></p>
                </div>
                <p className={`font-display text-lg font-extrabold tracking-tight ${totalBudget > 0 && totalPercent >= 100 ? 'text-rose-600 dark:text-rose-400' : 'theme-text'}`}>{totalBudget > 0 ? `${totalPercent}%` : 'Belum ada anggaran'}</p>
            </div>
            <div className="space-y-5">
                {expenseCategories.map((category) => {
                    const budget = budgetFor(category);
                    const spent = spentByCategory[category] || 0;
                    const percent = budget ? Math.round((spent / budget.amount) * 100) : 0;
                    const remaining = budget ? budget.amount - spent : 0;
                    return (
                        <div key={category}>
                            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-sm font-bold theme-text">{category}</span>
                                <span className="text-xs theme-text-muted">{formatRupiah(spent)} dari {budget ? formatRupiah(budget.amount) : 'Belum diatur'}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-500/10">
                                    <div className={`h-full rounded-full transition-all ${progressTone(percent)}`} style={{ width: `${budget ? Math.min(100, percent) : 0}%` }} />
                                </div>
                                <span className={`w-11 shrink-0 text-right text-xs font-bold ${budget && percent >= 100 ? 'text-rose-600 dark:text-rose-400' : 'theme-text-secondary'}`}>{budget ? `${percent}%` : '—'}</span>
                                <button type="button" onClick={() => openBudget(category)} className="shrink-0 rounded-lg px-2 py-1 text-xs font-bold accent-text transition hover:opacity-80">{budget ? 'Ubah' : 'Atur anggaran'}</button>
                            </div>
                            <p className={`mt-1.5 text-xs ${budget && remaining < 0 ? 'font-semibold text-rose-600 dark:text-rose-400' : 'theme-text-muted'}`}>
                                {budget ? (remaining >= 0 ? `Sisa ${formatRupiah(remaining)}` : `Lebih ${formatRupiah(-remaining)} dari anggaran`) : 'Atur anggaran untuk memantau pengeluaran kategori ini.'}
                            </p>
                        </div>
                    );
                })}
            </div>

            <Modal
                isOpen={Boolean(editingCategory)}
                onClose={() => setEditingCategory(null)}
                title={`Atur anggaran ${editingCategory || ''}`}
                description={`Batas pengeluaran ${editingCategory || ''} untuk ${monthLabel(currentMonth)}.`}
                maxWidth="sm"
            >
                <form onSubmit={saveBudget} className="space-y-4">
                    <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                        Anggaran (Rp)
                        <input type="number" min="1" required autoFocus value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" className="field px-3.5 py-3 text-sm font-normal" />
                    </label>
                    {error && <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
                    <div className="flex items-center justify-between gap-2 pt-2">
                        {budgetFor(editingCategory) ? (
                            <button type="button" disabled={isSaving} onClick={() => { const budget = budgetFor(editingCategory); setEditingCategory(null); onRequestDelete(budget.id, editingCategory); }} className="rounded-xl px-3 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400">Hapus anggaran</button>
                        ) : <span />}
                        <div className="flex gap-2">
                            <button type="button" disabled={isSaving} onClick={() => setEditingCategory(null)} className="btn-ghost px-4 py-2.5 text-sm">Batal</button>
                            <button type="submit" disabled={isSaving} className="btn-primary px-5 py-2.5 text-sm">{isSaving ? 'Menyimpan...' : 'Simpan'}</button>
                        </div>
                    </div>
                </form>
            </Modal>
        </section>
    );
}

function NotesPage({ notes, onRemove, onEdit, onAdd }) {
    return (
        <div>
            <PageIntro title="Catatan & jurnal" text="Tidak perlu sempurna. Tulis saja apa yang sedang ada di pikiran." action="Tulis catatan" onAction={onAdd} />
            {notes.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{notes.map((note) => (
                <article key={note.id} className="card group relative p-5 sm:p-6">
                    <div className="mb-4 flex items-center justify-between">
                        <div className="icon-chip chip-accent h-10 w-10"><BookOpen size={18} /></div>
                        <div className="flex items-center gap-0.5">
                            <button type="button" aria-label={`Ubah catatan ${note.title}`} onClick={() => onEdit('note', note)} className="rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-emerald-500/10 hover:text-emerald-600 focus-visible:opacity-100 group-hover:opacity-100"><Pencil size={15} /></button>
                            <button type="button" aria-label={`Hapus catatan ${note.title}`} onClick={() => onRemove(note.id)} className="rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-rose-500/10 hover:text-rose-500 focus-visible:opacity-100 group-hover:opacity-100"><Trash2 size={15} /></button>
                        </div>
                    </div>
                    <h2 className="font-display font-extrabold tracking-tight theme-text">{note.title}</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed theme-text-secondary">{note.body}</p><p className="mt-5 flex items-center gap-1.5 border-t pt-4 text-xs theme-text-muted theme-border"><Clock3 size={13} />{formatDate(note.date, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </article>
            ))}</div> : <div className="card p-10"><EmptyState icon={BookOpen} text="Belum ada catatan. Sisihkan waktu sejenak untuk menulis." /></div>}
        </div>
    );
}

function ReportsPage({ transactions }) {
    const monthly = useMemo(() => {
        return Array.from({ length: 6 }, (_, index) => {
            const date = new Date(today.getFullYear(), today.getMonth() - (5 - index), 1);
            const key = monthKey(dateKey(date));
            const rows = transactions.filter((item) => monthKey(item.date) === key);
            return {
                label: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date),
                income: rows.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0),
                expenses: rows.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0),
            };
        });
    }, [transactions]);
    const maxValue = Math.max(1, ...monthly.flatMap((item) => [item.income, item.expenses]));
    const expensesByCategory = transactions.filter((item) => item.type === 'expense').reduce((groups, item) => ({ ...groups, [item.category]: (groups[item.category] || 0) + item.amount }), {});
    const categoryEntries = Object.entries(expensesByCategory).sort((a, b) => b[1] - a[1]);
    return (
        <div>
            <PageIntro title="Laporan keuangan" text="Angka hanya cerita—gunakan untuk melihat kebiasaan, bukan menghakimi diri." />
            <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
                <section className="card p-5 sm:p-6">
                    <div className="mb-7"><h2 className="font-display font-extrabold tracking-tight theme-text">Arus uang</h2><p className="mt-1 text-xs theme-text-muted">Pemasukan dan pengeluaran enam bulan terakhir</p></div>
                    <div className="flex h-52 items-end justify-around gap-3 border-b pb-2 theme-border">
                        {monthly.map((item) => <div key={item.label} className="flex h-full flex-1 items-end justify-center gap-1.5">
                            <div title={`Pemasukan ${formatRupiah(item.income)}`} className="w-4 rounded-t-lg bg-emerald-500/90 transition-all hover:bg-emerald-500 sm:w-7" style={{ height: `${Math.max(item.income ? 8 : 2, (item.income / maxValue) * 100)}%` }} />
                            <div title={`Pengeluaran ${formatRupiah(item.expenses)}`} className="w-4 rounded-t-lg bg-rose-400/90 transition-all hover:bg-rose-400 sm:w-7" style={{ height: `${Math.max(item.expenses ? 8 : 2, (item.expenses / maxValue) * 100)}%` }} />
                        </div>)}
                    </div>
                    <div className="mt-3 flex justify-around">{monthly.map((item, index) => <span key={`${item.label}-${index}`} className="flex-1 text-center text-xs theme-text-muted">{item.label}</span>)}</div>
                    <div className="mt-5 flex justify-center gap-5 text-xs theme-text-secondary"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />Pemasukan</span><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />Pengeluaran</span></div>
                </section>
                <section className="card p-5 sm:p-6">
                    <h2 className="font-display font-extrabold tracking-tight theme-text">Pengeluaran per kategori</h2><p className="mb-5 mt-1 text-xs theme-text-muted">Dari semua transaksi yang dicatat</p>
                    {categoryEntries.length ? <div className="space-y-4">{categoryEntries.map(([category, amount], index) => <div key={category}><div className="mb-1.5 flex justify-between gap-2 text-xs"><span className="font-semibold theme-text">{category}</span><span className="font-display font-bold theme-text-secondary">{formatRupiah(amount)}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-500/10"><div className={`h-full rounded-full ${['bg-emerald-500', 'bg-teal-400', 'bg-amber-400', 'bg-violet-400'][index % 4]}`} style={{ width: `${Math.max(4, (amount / Math.max(...categoryEntries.map(([, value]) => value))) * 100)}%` }} /></div></div>)}</div> : <EmptyState icon={Wallet} text="Kategori pengeluaranmu akan muncul setelah ada transaksi." />}
                </section>
            </div>
        </div>
    );
}

function Root() {
    return <ThemeProvider><App /></ThemeProvider>;
}

createRoot(document.getElementById('root')).render(<Root />);
