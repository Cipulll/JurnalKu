import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    ArrowDownLeft,
    ArrowRight,
    ArrowUpRight,
    BookOpen,
    CalendarDays,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Circle,
    Clock3,
    Download,
    Eye,
    EyeOff,
    Pencil,
    PiggyBank,
    Pin,
    PinOff,
    Plus,
    Repeat,
    Search,
    Sparkles,
    Trash2,
    Wallet,
    X,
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
const recurrenceOptions = [
    { value: 'none', label: 'Tidak berulang' },
    { value: 'daily', label: 'Harian' },
    { value: 'weekly', label: 'Mingguan' },
    { value: 'monthly', label: 'Bulanan' },
];
const recurrenceLabel = (value) => (recurrenceOptions.find((option) => option.value === value) || {}).label || '';
const weekdayLabels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const downloadFile = (filename, content, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Tunda revoke: di sebagian browser mobile unduhan bisa batal bila
    // URL dicabut sinkron tepat setelah click().
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const csvCell = (value) => {
    const text = String(value ?? '');
    // Cegah formula injection saat CSV dibuka di spreadsheet.
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
};

const notePoints = (body) => String(body || '')
    .split('\n')
    .map((line) => line.trim().replace(/^[-\u2022]\s*/, '').trim())
    .filter(Boolean);

const sortNotes = (items) => [...items].sort((a, b) =>
    Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
    || String(b.date).localeCompare(String(a.date))
    || b.id - a.id);

// Urutan lokal disamakan dengan urutan dari server agar daftar tidak
// berubah posisi setelah halaman dimuat ulang.
const sortTasks = (items) => [...items].sort((a, b) =>
    Number(Boolean(a.done)) - Number(Boolean(b.done))
    || String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'))
    || b.id - a.id);
const sortTransactions = (items) => [...items].sort((a, b) =>
    String(b.date).localeCompare(String(a.date)) || b.id - a.id);

const daysOverdue = (task) => {
    if (!task || task.done || !task.dueDate) return 0;
    const due = new Date(`${task.dueDate}T00:00:00`);
    const now = new Date(dateKey(today) + 'T00:00:00');
    return Math.max(0, Math.round((now - due) / 86400000));
};

function NoteBody({ note, className = '', wide = false, collapsible = false }) {
    const [expanded, setExpanded] = useState(false);
    const isPoints = (note.noteType || 'text') === 'points';
    const points = isPoints ? notePoints(note.body) : [];
    const body = String(note.body || '');
    const isLong = collapsible && (isPoints ? points.length > 6 : body.length > 280 || body.split('\n').length > 4);
    const toggle = isLong ? (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)} className="mt-2 text-xs font-bold accent-text transition hover:opacity-80">
            {expanded ? 'Tutup' : 'Lihat selengkapnya'}
        </button>
    ) : null;
    if (isPoints && points.length) {
        const visible = isLong && !expanded ? points.slice(0, 6) : points;
        return (
            <div className={className}>
                <ul className={`list-disc space-y-1 pl-5 text-sm leading-relaxed theme-text-secondary ${wide && visible.length > 6 ? 'sm:columns-2 sm:gap-10 xl:columns-3 [&>li]:break-inside-avoid' : ''}`}>
                    {visible.map((point, index) => <li key={index}>{point}</li>)}
                </ul>
                {toggle}
            </div>
        );
    }
    const preview = isLong && !expanded ? `${body.slice(0, 280).trimEnd()}…` : body;
    return (
        <div className={className}>
            <p className="whitespace-pre-wrap text-sm leading-relaxed theme-text-secondary">{preview}</p>
            {toggle}
        </div>
    );
}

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
    const [goals, setGoals] = useState([]);
    const [isBootstrapping, setIsBootstrapping] = useState(true);
    const [bootstrapError, setBootstrapError] = useState('');
    const [requestError, setRequestError] = useState('');
    const [toast, setToast] = useState('');
    const [sessionNotice, setSessionNotice] = useState('');
    const [isPasswordOpen, setIsPasswordOpen] = useState(false);
    const [passwordForm, setPasswordForm] = useState({ current_password: '', password: '', password_confirmation: '' });
    const [visiblePasswords, setVisiblePasswords] = useState({});
    const [passwordError, setPasswordError] = useState('');
    const [isChangingPassword, setIsChangingPassword] = useState(false);

    const showToast = (message) => {
        setToast(message);
        window.clearTimeout(showToast.timer);
        showToast.timer = window.setTimeout(() => setToast(''), 3200);
    };
    const [formError, setFormError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [form, setForm] = useState({ title: '', body: '', amount: '', date: dateKey(today), category: 'Makanan', type: 'expense', recurrence: 'none', noteType: 'text' });

    const applyBootstrap = (data) => {
        setUser(data.user);
        setTasks(data.tasks);
        setTransactions(data.transactions);
        setNotes(data.notes);
        setBudgets(data.budgets || []);
        setGoals(data.goals || []);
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

    // Tab yang dibiarkan terbuka melewati tengah malam (apalagi ganti
    // bulan) harus memuat ulang agar "hari ini"/"bulan ini" tidak basi.
    useEffect(() => {
        const loadedDay = dateKey(today);
        const checkDay = () => {
            if (dateKey(new Date()) !== loadedDay) window.location.reload();
        };
        document.addEventListener('visibilitychange', checkDay);
        window.addEventListener('focus', checkDay);
        return () => {
            document.removeEventListener('visibilitychange', checkDay);
            window.removeEventListener('focus', checkDay);
        };
    }, []);

    useEffect(() => {
        const onSessionExpired = () => {
            setUser(null);
            setTasks([]);
            setTransactions([]);
            setNotes([]);
            setBudgets([]);
            setGoals([]);
            setModalAction(null);
            setDeleteTarget(null);
            setSessionNotice('Sesimu sudah berakhir. Silakan masuk lagi untuk melanjutkan.');
        };
        window.addEventListener('jurnalku:session-expired', onSessionExpired);
        return () => window.removeEventListener('jurnalku:session-expired', onSessionExpired);
    }, []);

    const monthTransactions = transactions.filter((item) => monthKey(item.date) === currentMonth);
    const income = monthTransactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
    const expenses = monthTransactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
    const pendingTasks = tasks.filter((task) => !task.done);
    const sortedNotes = useMemo(() => sortNotes(notes), [notes]);
    const pageInfo = {
        dashboard: ['Ringkasan', 'Satu tempat untuk melihat hal-hal pentingmu.'],
        tasks: ['Daftar Tugas', 'Langkah kecil hari ini, kemajuan besar nanti.'],
        finance: ['Catatan Keuangan', 'Kenali ke mana uangmu pergi dan datang.'],
        savings: ['Tabungan', 'Kumpulkan sedikit demi sedikit untuk hal besar.'],
        notes: ['Catatan', 'Simpan pikiran, ide, dan momen berharga.'],
        calendar: ['Kalender', 'Lihat harimu dalam satu pandangan.'],
        reports: ['Laporan Bulanan', 'Lihat perjalanan keuanganmu bulan ini.'],
    };

    const closeActionModal = () => {
        setModalAction(null);
        setEditingItem(null);
    };

    const openAction = (action) => {
        setEditingItem(null);
        setForm({ title: '', body: '', amount: '', date: dateKey(today), category: 'Makanan', type: 'expense', recurrence: 'none', noteType: 'text' });
        setFormError('');
        setModalAction(action);
    };

    const openEdit = (kind, item) => {
        setFormError('');
        if (kind === 'task') {
            setForm({ title: item.title, body: '', amount: '', date: item.dueDate || '', category: 'Makanan', type: 'expense', recurrence: item.recurrence || 'none', noteType: 'text' });
        } else if (kind === 'transaction') {
            setForm({ title: item.title, body: '', amount: String(item.amount), date: item.date, category: item.category, type: item.type, recurrence: 'none', noteType: 'text' });
        } else {
            setForm({ title: item.title, body: item.body, amount: '', date: item.date, category: 'Makanan', type: 'expense', recurrence: 'none', noteType: item.noteType || 'text' });
        }
        setEditingItem({ kind, id: item.id });
        setModalAction(kind);
    };

    const saveAction = async (event) => {
        event.preventDefault();
        if (isSaving) return;
        setFormError('');
        setIsSaving(true);

        try {
            if (modalAction === 'task') {
                if (editingItem) {
                    const updated = await api.updateTask(editingItem.id, { title: form.title.trim(), date: form.date || null, recurrence: form.recurrence });
                    setTasks((items) => sortTasks(items.map((item) => item.id === editingItem.id ? updated : item)));
                } else {
                    const task = await api.createTask({ title: form.title.trim(), date: form.date || null, recurrence: form.recurrence });
                    setTasks((items) => sortTasks([task, ...items]));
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
                    setTransactions((items) => sortTransactions(items.map((item) => item.id === editingItem.id ? updated : item)));
                } else {
                    const transaction = await api.createTransaction(payload);
                    setTransactions((items) => sortTransactions([transaction, ...items]));
                }
            } else if (modalAction === 'note') {
                if (editingItem) {
                    const updated = await api.updateNote(editingItem.id, {
                        title: form.title.trim(),
                        body: form.body.trim(),
                        date: form.date,
                        noteType: form.noteType || 'text',
                    });
                    setNotes((items) => items.map((item) => item.id === editingItem.id ? updated : item));
                } else {
                    const note = await api.createNote({
                        title: form.title.trim(),
                        body: form.body.trim(),
                        date: form.date,
                        noteType: form.noteType || 'text',
                    });
                    setNotes((items) => [note, ...items]);
                }
            } else {
                throw new Error('Jenis catatan tidak dikenali.');
            }

            closeActionModal();
            showToast(editingItem ? 'Perubahan tersimpan.' : 'Berhasil ditambahkan.');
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
            setTasks((items) => {
                const mapped = items.map((item) => item.id === id ? updated : item);
                return sortTasks(updated.nextTask ? [updated.nextTask, ...mapped] : mapped);
            });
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

    const togglePinNote = async (id) => {
        const note = notes.find((entry) => entry.id === id);
        if (!note) return;
        try {
            const updated = await api.updateNote(id, { pinned: !note.pinned });
            setNotes((items) => items.map((item) => item.id === id ? updated : item));
            setRequestError('');
        } catch (error) {
            setRequestError(error.message);
        }
    };

    const requestDeleteNote = (id) => {
        const note = notes.find((entry) => entry.id === id);
        if (note?.pinned) {
            setRequestError(`"${note.title}" sedang disematkan, jadi tidak bisa dihapus. Lepas sematannya dulu kalau memang ingin menghapus.`);
            return;
        }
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

    const saveGoal = async (id, payload) => {
        const saved = id ? await api.updateGoal(id, payload) : await api.saveGoal(payload);
        setGoals((items) => {
            const exists = items.some((item) => item.id === saved.id);
            return exists
                ? items.map((item) => item.id === saved.id ? saved : item)
                : [saved, ...items];
        });
        setRequestError('');
    };

    const adjustGoal = async (goal, newSavedAmount) => {
        const updated = await api.updateGoal(goal.id, { saved_amount: newSavedAmount });
        setGoals((items) => items.map((item) => item.id === goal.id ? updated : item));
        setRequestError('');
    };

    const requestDeleteGoal = (id) => {
        const goal = goals.find((item) => item.id === id);
        setDeleteTarget({ kind: 'goal', id, title: goal?.title || 'target ini' });
    };

    const performDelete = async () => {
        if (!deleteTarget || isDeleting) return;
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
            } else if (deleteTarget.kind === 'goal') {
                await api.deleteGoal(deleteTarget.id);
                setGoals((items) => items.filter((item) => item.id !== deleteTarget.id));
            } else if (deleteTarget.kind === 'doneTasks') {
                const doneIds = tasks.filter((task) => task.done).map((task) => task.id);
                await Promise.all(doneIds.map((id) => api.deleteTask(id)));
                setTasks((items) => items.filter((task) => !task.done));
            }
            setDeleteTarget(null);
            setRequestError('');
            showToast('Berhasil dihapus.');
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
                    : deleteTarget.kind === 'goal'
                        ? 'Hapus target ini?'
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
            setGoals([]);
            setActivePage('dashboard');
        } catch (error) {
            setRequestError(error.message);
        }
    };

    const openChangePassword = () => {
        setPasswordForm({ current_password: '', password: '', password_confirmation: '' });
        setVisiblePasswords({});
        setPasswordError('');
        setIsPasswordOpen(true);
    };

    const submitChangePassword = async (event) => {
        event.preventDefault();
        if (isChangingPassword) return;
        setPasswordError('');
        if (passwordForm.password !== passwordForm.password_confirmation) {
            setPasswordError('Konfirmasi kata sandi baru tidak sama.');
            return;
        }
        setIsChangingPassword(true);
        try {
            await api.changePassword(passwordForm);
            setIsPasswordOpen(false);
            setPasswordForm({ current_password: '', password: '', password_confirmation: '' });
            showToast('Kata sandi berhasil diubah.');
        } catch (error) {
            const firstError = error.errors ? Object.values(error.errors).flat()[0] : '';
            setPasswordError(firstError || error.message || 'Kata sandi gagal diubah. Coba lagi.');
        } finally {
            setIsChangingPassword(false);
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
        return <AuthPage onAuthenticated={loadBootstrap} notice={sessionNotice} />;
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
                    onChangePassword={openChangePassword}
                />
                <div className="min-w-0 flex-1">
                    <Navbar title={titles[0]} subtitle={titles[1]} onMenuClick={() => setIsMobileOpen(true)} />
                    <main className="mx-auto max-w-7xl p-4 sm:p-7 lg:p-9">
                        {toast && <div role="status" aria-live="polite" className="toast">{toast}</div>}
                        {requestError && <div role="alert" className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-500/10 px-4 py-3 text-sm text-rose-800 dark:text-rose-200"><span>{requestError}</span><button type="button" aria-label="Tutup pesan" onClick={() => setRequestError('')}><span aria-hidden="true">×</span></button></div>}
                        <div key={activePage} className="animate-fade-up">
                        {activePage === 'dashboard' && (
                            <Dashboard
                                income={income}
                                expenses={expenses}
                                pendingTasks={pendingTasks}
                                tasks={tasks}
                                transactions={transactions}
                                notes={sortedNotes}
                                setActivePage={setActivePage}
                                onQuickAction={quickAction}
                                toggleTask={toggleTask}
                                onEdit={openEdit}
                            />
                        )}
                        {activePage === 'tasks' && <TasksPage tasks={tasks} onToggle={toggleTask} onRemove={requestDeleteTask} onEdit={openEdit} onAdd={() => quickAction('task')} onClearDone={requestClearDone} />}
                        {activePage === 'finance' && <FinancePage transactions={transactions} budgets={budgets} onRemove={requestDeleteTransaction} onEdit={openEdit} onAdd={() => quickAction('transaction')} onSaveBudget={saveBudget} onRequestDeleteBudget={requestDeleteBudget} />}
                        {activePage === 'savings' && <GoalsPage goals={goals} onSaveGoal={saveGoal} onAdjustGoal={adjustGoal} onDeleteGoal={requestDeleteGoal} />}
                        {activePage === 'notes' && <NotesPage notes={sortedNotes} onRemove={requestDeleteNote} onEdit={openEdit} onAdd={() => quickAction('note')} onTogglePin={togglePinNote} />}
                        {activePage === 'calendar' && <CalendarPage tasks={tasks} transactions={transactions} notes={sortedNotes} onToggle={toggleTask} onEdit={openEdit} onRemoveTask={requestDeleteTask} onRemoveTransaction={requestDeleteTransaction} onRemoveNote={requestDeleteNote} />}
                        {activePage === 'reports' && <ReportsPage user={user} tasks={tasks} transactions={transactions} notes={sortedNotes} budgets={budgets} goals={goals} />}
                        </div>
                    </main>
                </div>
            </div>

            <Modal
                isOpen={Boolean(modalAction)}
                onClose={closeActionModal}
                title={actionTitle(modalAction, Boolean(editingItem))}
                description={actionDescription(modalAction, Boolean(editingItem))}
                maxWidth={modalAction === 'note' ? '3xl' : 'md'}
            >
                <form onSubmit={saveAction} className={modalAction === 'note' ? 'space-y-5' : 'space-y-4'}>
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
                            maxLength="160"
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
                                <input type="number" inputMode="numeric" min="1" step="1" required value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0" className="field px-3.5 py-3 text-sm font-normal" />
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
                        <div className="space-y-1.5">
                            <span className="block text-xs font-semibold theme-text-secondary">Tipe catatan</span>
                            <div className="grid grid-cols-2 gap-1 rounded-xl border p-1 theme-border" role="group" aria-label="Tipe catatan">
                                <button type="button" aria-pressed={form.noteType !== 'points'} onClick={() => setForm({ ...form, noteType: 'text' })} className={`rounded-lg px-3 py-2 text-sm font-bold transition ${form.noteType !== 'points' ? 'accent-bg-soft accent-ink' : 'theme-text-muted'}`}>Kalimat biasa</button>
                                <button type="button" aria-pressed={form.noteType === 'points'} onClick={() => setForm({ ...form, noteType: 'points' })} className={`rounded-lg px-3 py-2 text-sm font-bold transition ${form.noteType === 'points' ? 'accent-bg-soft accent-ink' : 'theme-text-muted'}`}>Poin-poin</button>
                            </div>
                        </div>
                    )}
                    {modalAction === 'note' && (
                        <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                            Isi catatan
                            <textarea required rows="10" maxLength="10000" value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} placeholder={form.noteType === 'points' ? 'Satu poin per baris, contoh:\n- Ban depan Honda Rp280.000\n- Sisa: oli gardan, kampas ganda' : 'Tulis dengan bebas...'} className="field min-h-[240px] resize-y px-4 py-3.5 text-[15px] font-normal leading-relaxed sm:min-h-[320px]" />
                            <span className="block text-[11px] font-normal theme-text-muted">{form.noteType === 'points' ? 'Setiap baris jadi satu poin. Tanda - atau • di awal baris boleh dipakai, boleh juga tidak.' : 'Tulis bebas seperti kalimat biasa.'}</span>
                        </label>
                    )}
                    <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                        {modalAction === 'task' ? 'Tanggal (opsional)' : 'Tanggal'}
                        <input type="date" required={modalAction !== 'task'} value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} className="field px-3.5 py-3 text-sm font-normal" />
                        {modalAction === 'task' && <span className="block text-[11px] font-normal theme-text-muted">Kosongkan kalau tugas ini belum punya tenggat.</span>}
                    </label>
                    {modalAction === 'task' && (
                        <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                            Berulang
                            <select value={form.recurrence} onChange={(event) => setForm({ ...form, recurrence: event.target.value })} className="field px-3 py-3 text-sm font-normal">
                                {recurrenceOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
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
                isOpen={isPasswordOpen}
                onClose={() => setIsPasswordOpen(false)}
                title="Ubah kata sandi"
                description="Masukkan kata sandi saat ini, lalu kata sandi baru minimal 8 karakter."
                maxWidth="md"
            >
                <form onSubmit={submitChangePassword} className="space-y-4">
                    {[
                        ['current_password', 'Kata sandi saat ini', 'current-password'],
                        ['password', 'Kata sandi baru', 'new-password'],
                        ['password_confirmation', 'Konfirmasi kata sandi baru', 'new-password'],
                    ].map(([field, label, autoComplete]) => (
                        <label key={field} className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                            {label}
                            <span className="relative block">
                                <input
                                    autoFocus={field === 'current_password'}
                                    required
                                    minLength={field === 'current_password' ? undefined : 8}
                                    type={visiblePasswords[field] ? 'text' : 'password'}
                                    autoComplete={autoComplete}
                                    value={passwordForm[field]}
                                    onChange={(event) => setPasswordForm({ ...passwordForm, [field]: event.target.value })}
                                    className="field px-3.5 py-3 pr-11 text-sm font-normal"
                                />
                                <button
                                    type="button"
                                    aria-label={visiblePasswords[field] ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`}
                                    aria-pressed={Boolean(visiblePasswords[field])}
                                    onClick={() => setVisiblePasswords({ ...visiblePasswords, [field]: !visiblePasswords[field] })}
                                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-2 theme-text-muted theme-surface-hover"
                                >
                                    {visiblePasswords[field] ? <EyeOff size={17} /> : <Eye size={17} />}
                                </button>
                            </span>
                        </label>
                    ))}
                    {passwordError && <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{passwordError}</p>}
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" disabled={isChangingPassword} onClick={() => setIsPasswordOpen(false)} className="btn-ghost px-4 py-2.5 text-sm">Batal</button>
                        <button type="submit" disabled={isChangingPassword} className="btn-primary px-5 py-2.5 text-sm">{isChangingPassword ? 'Mengubah...' : 'Ubah kata sandi'}</button>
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

function Dashboard({ income, expenses, pendingTasks, tasks, transactions, notes, setActivePage, onQuickAction, toggleTask, onEdit }) {
    const overdueCount = pendingTasks.filter((task) => daysOverdue(task) > 0).length;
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
                <StatCard label="Pemasukan bulan ini" value={formatRupiah(income)} icon={ArrowDownLeft} tone="chip-emerald" helper={`${monthLabel(currentMonth)} · mulai dari nol tiap awal bulan`} />
                <StatCard label="Pengeluaran bulan ini" value={formatRupiah(expenses)} icon={ArrowUpRight} tone="chip-rose" helper="Tetap sadar, tanpa perlu menghakimi" />
                <StatCard label="Sisa dana bulan ini" value={formatRupiah(income - expenses)} icon={Wallet} tone="chip-accent" helper="Pemasukan dikurangi pengeluaran bulan ini" />
            </section>

            <section className="grid items-start gap-6 xl:grid-cols-[1.15fr_0.85fr]">
                <div className="card p-5 sm:p-6">
                    <SectionHeading title="Fokus hari ini" helper={overdueCount > 0 ? `${overdueCount} tugas terlambat dari ${pendingTasks.length} tugas belum selesai` : `${pendingTasks.length} tugas belum selesai`} action="Semua tugas" onAction={() => setActivePage('tasks')} />
                    <div className="space-y-1">
                        {pendingTasks.slice(0, 4).map((task) => (
                            <TaskRow key={task.id} task={task} onToggle={toggleTask} onEdit={onEdit} />
                        ))}
                        {pendingTasks.length === 0 && <EmptyState icon={CheckCircle2} text={tasks.length ? 'Semua tugas sudah selesai. Nikmati jedanya.' : 'Belum ada tugas. Mulai dari satu hal kecil.'} />}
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
    const overdue = daysOverdue(task);
    return (
        <div className="group flex items-center gap-3 rounded-2xl px-2.5 py-3 transition theme-surface-hover">
            <button type="button" aria-label={task.done ? 'Tandai belum selesai' : 'Tandai selesai'} onClick={() => onToggle(task.id)} className={`shrink-0 rounded-full transition ${task.done ? 'accent-text' : 'theme-text-muted'}`}>
                {task.done ? <CheckCircle2 size={21} /> : <Circle size={21} />}
            </button>
            <span className={`min-w-0 flex-1 text-sm ${task.done ? 'text-slate-400 line-through dark:text-slate-500' : 'font-medium theme-text'}`}>{task.title}</span>
            {task.recurrence && task.recurrence !== 'none' && (
                <span className="hidden shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold theme-text-muted accent-bg-soft sm:inline-flex"><Repeat size={11} />{recurrenceLabel(task.recurrence)}</span>
            )}
            {overdue > 0
                ? <span className="shrink-0 whitespace-nowrap rounded-full bg-rose-500/10 px-2 py-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 sm:px-2.5 sm:text-[11px]">Terlambat {overdue} hari</span>
                : <span className="hidden shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold theme-text-muted accent-bg-soft sm:block">{!task.dueDate ? 'Tanpa tenggat' : task.dueDate === dateKey(today) ? 'Hari ini' : formatDate(task.dueDate, { day: 'numeric', month: 'short' })}</span>}
            {onEdit && <button type="button" aria-label={`Ubah ${task.title}`} onClick={() => onEdit('task', task)} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-500/10"><Pencil size={15} /></button>}
            {onRemove && <button type="button" aria-label={`Hapus ${task.title}`} onClick={() => onRemove(task.id)} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"><Trash2 size={15} /></button>}
        </div>
    );
}

function TransactionRow({ item, onRemove, onEdit }) {
    const isIncome = item.type === 'income';
    return (
        <div className="group flex items-center gap-3 rounded-2xl px-1 py-2 transition theme-surface-hover">
            <div className={`icon-chip h-10 w-10 max-[420px]:hidden ${isIncome ? 'chip-emerald' : 'chip-rose'}`}>
                {isIncome ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}
            </div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold theme-text">{item.title}</p><p className="mt-0.5 text-xs theme-text-muted">{item.category} · {formatDate(item.date, { day: 'numeric', month: 'short' })}</p></div>
            <span className={`whitespace-nowrap font-display text-sm font-extrabold tracking-tight ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'theme-text'}`}>{isIncome ? '+' : '−'}{formatRupiah(item.amount)}</span>
            {onEdit && <button type="button" aria-label={`Ubah ${item.title}`} onClick={() => onEdit('transaction', item)} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-500/10"><Pencil size={15} /></button>}
            {onRemove && <button type="button" aria-label={`Hapus ${item.title}`} onClick={() => onRemove(item.id)} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"><Trash2 size={15} /></button>}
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
            <PageIntro title="Tugas" text="Kamu tidak harus menyelesaikan semuanya sekaligus." action="Tambah tugas" onAction={onAdd} />
            <div className="grid items-start gap-6 lg:grid-cols-2">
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
    const monthOptions = useMemo(() => [...new Set([currentMonth, ...transactions.map((item) => monthKey(item.date))])].sort().reverse(), [transactions]);
    const filtered = transactions.filter((item) => {
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        if (monthKey(item.date) !== monthFilter) return false;
        if (query.trim() && !item.title.toLowerCase().includes(query.trim().toLowerCase())) return false;
        return true;
    });
    const monthTransactions = transactions.filter((item) => monthKey(item.date) === monthFilter);
    const totalIncome = monthTransactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
    const totalExpenses = monthTransactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
    const isCurrentMonth = monthFilter === currentMonth;
    const periodLabel = isCurrentMonth ? 'bulan ini' : monthLabel(monthFilter);
    const filterHelper = isCurrentMonth ? `${monthLabel(monthFilter)} · mulai dari nol tiap awal bulan` : monthLabel(monthFilter);
    return (
        <div>
            <PageIntro title="Keuangan" text="Otomatis mulai dari nol tiap awal bulan. Data bulan sebelumnya tidak dihapus—lihat lagi lewat pilihan bulan di bawah." action="Tambah transaksi" onAction={onAdd} />
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <StatCard label={`Pemasukan ${periodLabel}`} value={formatRupiah(totalIncome)} icon={ArrowDownLeft} tone="chip-emerald" helper={filterHelper} />
                <StatCard label={`Pengeluaran ${periodLabel}`} value={formatRupiah(totalExpenses)} icon={ArrowUpRight} tone="chip-rose" helper={filterHelper} />
                <StatCard label={`Sisa dana ${periodLabel}`} value={formatRupiah(totalIncome - totalExpenses)} icon={Wallet} tone="chip-accent" helper={filterHelper} />
            </div>
            <BudgetSection transactions={transactions} budgets={budgets} onSave={onSaveBudget} onRequestDelete={onRequestDeleteBudget} />
            <div className="card p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-display font-extrabold tracking-tight theme-text">Transaksi {periodLabel}</h2><span className="rounded-full px-2.5 py-1 text-xs font-bold accent-bg-soft accent-ink">{filtered.length}</span></div>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                    <div className="flex rounded-xl border p-1 theme-border" role="group" aria-label="Filter jenis transaksi">
                        {[['all', 'Semua'], ['income', 'Masuk'], ['expense', 'Keluar']].map(([value, label]) => (
                            <button key={value} type="button" onClick={() => setTypeFilter(value)} className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${typeFilter === value ? 'accent-bg-soft accent-ink' : 'theme-text-muted theme-surface-hover'}`}>{label}</button>
                        ))}
                    </div>
                    <select value={monthFilter} onChange={(event) => setMonthFilter(event.target.value)} aria-label="Pilih bulan" className="field field-auto px-3 py-2 text-sm font-normal">
                        {monthOptions.map((key) => <option key={key} value={key}>{monthLabel(key)}{key === currentMonth ? ' (bulan ini)' : ''}</option>)}
                    </select>
                    {!isCurrentMonth && <button type="button" onClick={() => setMonthFilter(currentMonth)} className="rounded-lg px-3 py-1.5 text-xs font-bold accent-bg-soft accent-ink transition">Kembali ke bulan ini</button>}
                    <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari judul transaksi..." aria-label="Cari transaksi" className="field field-flex px-3 py-2 text-sm font-normal" />
                </div>
                {filtered.length ? <div className="divide-y theme-border">{filtered.map((item) => <TransactionRow key={item.id} item={item} onRemove={onRemove} onEdit={onEdit} />)}</div> : <EmptyState icon={Wallet} text={monthTransactions.length ? 'Tidak ada transaksi yang cocok dengan filter.' : `Belum ada transaksi di ${monthLabel(monthFilter)}. Catatan keuangan mulai dari nol tiap awal bulan, dan bulan sebelumnya tetap bisa dilihat lewat pilihan bulan.`} />}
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
    const budgetedCategories = expenseCategories.filter((category) => budgetFor(category));
    const totalBudget = budgetedCategories.reduce((sum, category) => sum + budgetFor(category).amount, 0);
    const totalSpent = budgetedCategories.reduce((sum, category) => sum + (spentByCategory[category] || 0), 0);
    const totalPercent = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
    const budgetIncomplete = budgetedCategories.length < expenseCategories.length;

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
                    <p className="text-xs font-semibold theme-text-secondary">Terpakai dari kategori yang anggarannya diatur{budgetIncomplete && totalBudget > 0 ? ` (${budgetedCategories.length} dari ${expenseCategories.length} kategori)` : ''}</p>
                    <p className="mt-1 font-display text-xl font-extrabold tracking-tight theme-text">{formatRupiah(totalSpent)} <span className="text-sm font-bold theme-text-muted">dari {formatRupiah(totalBudget)}</span></p>
                    {budgetIncomplete && totalBudget > 0 && <p className="mt-1 text-xs theme-text-muted">Anggaran belum lengkap, jadi angka ini hanya menghitung kategori yang sudah diatur.</p>}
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
                        <input type="number" inputMode="numeric" min="1" step="1" required autoFocus value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" className="field px-3.5 py-3 text-sm font-normal" />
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

function NotesPage({ notes, onRemove, onEdit, onAdd, onTogglePin }) {
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');
    const keyword = query.trim().toLowerCase();
    const filtered = notes.filter((note) => {
        if (filter !== 'all' && (note.noteType || 'text') !== filter) return false;
        if (!keyword) return true;
        const haystack = `${note.title || ''}\n${note.body || ''}`.toLowerCase();
        return keyword.split(/\s+/).every((word) => haystack.includes(word));
    });
    const tabs = [
        { value: 'all', label: 'Semua' },
        { value: 'text', label: 'Kalimat' },
        { value: 'points', label: 'Poin' },
    ];
    return (
        <div>
            <PageIntro title="Catatanmu" text="Tidak perlu sempurna. Tulis saja apa yang sedang ada di pikiran." action="Tulis catatan" onAction={onAdd} />
            <div className="mb-5 flex flex-wrap items-center gap-3">
                <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
                    <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Cari judul atau isi catatan…"
                        aria-label="Cari catatan"
                        className="field py-2.5 pl-10 pr-10 text-sm"
                    />
                    {query && (
                        <button type="button" aria-label="Bersihkan pencarian" title="Bersihkan pencarian" onClick={() => setQuery('')} className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-500/10">
                            <X size={15} />
                        </button>
                    )}
                </div>
                <div className="inline-flex gap-1 rounded-xl border p-1 theme-border" role="group" aria-label="Filter tipe catatan">
                    {tabs.map((tab) => (
                        <button key={tab.value} type="button" aria-pressed={filter === tab.value} onClick={() => setFilter(tab.value)} className={`rounded-lg px-3.5 py-1.5 text-sm font-bold transition ${filter === tab.value ? 'accent-bg-soft accent-ink' : 'theme-text-muted'}`}>{tab.label}</button>
                    ))}
                </div>
                {keyword && <p className="text-xs font-semibold theme-text-muted" role="status">{filtered.length} hasil untuk “{query.trim()}”</p>}
            </div>
            {filtered.length ? <div className={`grid items-start gap-4 ${filtered.length === 1 ? '' : filtered.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3'}`}>{filtered.map((note) => (
                <article key={note.id} className="card group relative p-5 sm:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="icon-chip chip-accent h-10 w-10"><BookOpen size={18} /></div>
                            <span className="rounded-full px-2.5 py-1 text-[11px] font-bold accent-bg-soft accent-ink">{(note.noteType || 'text') === 'points' ? 'Poin' : 'Kalimat'}</span>
                            {note.pinned && <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold accent-bg-soft accent-ink"><Pin size={11} fill="currentColor" />Disematkan</span>}
                        </div>
                        <div className="flex items-center gap-0.5">
                            <button type="button" aria-pressed={Boolean(note.pinned)} aria-label={note.pinned ? `Lepas sematan catatan ${note.title}` : `Sematkan catatan ${note.title}`} title={note.pinned ? 'Lepas sematan' : 'Sematkan di atas'} onClick={() => onTogglePin(note.id)} className={`grid h-10 w-10 place-items-center rounded-lg transition ${note.pinned ? 'accent-bg-soft accent-ink' : 'text-slate-400 hover:bg-slate-500/10'}`}>{note.pinned ? <Pin size={16} fill="currentColor" /> : <PinOff size={16} />}</button>
                            <button type="button" aria-label={`Ubah catatan ${note.title}`} onClick={() => onEdit('note', note)} className="grid h-10 w-10 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-500/10"><Pencil size={15} /></button>
                            <button type="button" aria-disabled={Boolean(note.pinned)} aria-label={`Hapus catatan ${note.title}`} title={note.pinned ? 'Catatan disematkan tidak bisa dihapus' : undefined} onClick={() => onRemove(note.id)} className={`grid h-10 w-10 place-items-center rounded-lg transition ${note.pinned ? 'cursor-not-allowed text-slate-300 dark:text-slate-600' : 'text-slate-400 hover:bg-rose-500/10 hover:text-rose-500'}`}><Trash2 size={15} /></button>
                        </div>
                    </div>
                    <h2 className="font-display font-extrabold tracking-tight theme-text">{note.title}</h2>
                    <NoteBody note={note} className="mt-2" wide={filtered.length === 1} collapsible />
                    <p className="mt-5 flex items-center gap-1.5 border-t pt-4 text-xs theme-text-muted theme-border"><Clock3 size={13} />{formatDate(note.date, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </article>
            ))}</div> : <div className="card p-10"><EmptyState icon={BookOpen} text={keyword ? `Tidak ada catatan yang cocok dengan “${query.trim()}”. Coba kata lain, atau bersihkan pencarian.` : notes.length ? 'Tidak ada catatan dengan tipe ini.' : 'Belum ada catatan. Sisihkan waktu sejenak untuk menulis.'} />{keyword && <div className="mt-4 text-center"><button type="button" onClick={() => setQuery('')} className="rounded-lg px-3.5 py-2 text-sm font-bold accent-bg-soft accent-ink transition hover:opacity-80">Bersihkan pencarian</button></div>}</div>}
        </div>
    );
}

function ReportsPage({ user, tasks, transactions, notes, budgets, goals }) {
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
    const hasMonthlyData = monthly.some((item) => item.income > 0 || item.expenses > 0);
    return (
        <div>
            <PageIntro title="Laporan keuangan" text="Angka hanya cerita—gunakan untuk melihat kebiasaan, bukan menghakimi diri." />
            <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_0.7fr]">
                <section className="card p-5 sm:p-6">
                    <div className="mb-7"><h2 className="font-display font-extrabold tracking-tight theme-text">Arus uang</h2><p className="mt-1 text-xs theme-text-muted">Pemasukan dan pengeluaran enam bulan terakhir</p>{!hasMonthlyData && <p className="mt-2 rounded-xl accent-bg-soft px-3 py-2 text-xs font-semibold theme-text-secondary">Belum ada transaksi dalam enam bulan terakhir, jadi grafiknya masih kosong.</p>}</div>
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
                    {categoryEntries.length ? <div className="space-y-4">{categoryEntries.map(([category, amount], index) => <div key={category}><div className="mb-1.5 flex justify-between gap-2 text-xs"><span className="font-semibold theme-text">{category}</span><span className="font-display font-bold theme-text-secondary">{formatRupiah(amount)}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-500/10"><div className={`h-full rounded-full ${['bar-1', 'bar-2', 'bar-4', 'bar-3'][index % 4]}`} style={{ width: `${Math.max(4, (amount / Math.max(...categoryEntries.map(([, value]) => value))) * 100)}%` }} /></div></div>)}</div> : <EmptyState icon={Wallet} text="Kategori pengeluaranmu akan muncul setelah ada transaksi." />}
                </section>
            </div>
            <section className="card mt-6 p-5 sm:p-6">
                <h2 className="font-display font-extrabold tracking-tight theme-text">Ekspor data</h2>
                <p className="mt-1 text-xs theme-text-muted">Unduh salinan datamu kapan saja. File tersimpan di perangkatmu.</p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                        type="button"
                        onClick={() => {
                            const rows = sortTransactions(transactions);
                            const header = ['Tanggal', 'Judul', 'Kategori', 'Jenis', 'Jumlah'].map(csvCell).join(',');
                            const lines = rows.map((item) => [item.date, item.title, item.category, item.type === 'income' ? 'Pemasukan' : 'Pengeluaran', item.type === 'income' ? item.amount : -item.amount].map(csvCell).join(','));
                            downloadFile(`jurnalku-transaksi-${dateKey(today)}.csv`, '\uFEFF' + [header, ...lines].join('\n'), 'text/csv;charset=utf-8');
                        }}
                        className="btn-ghost px-4 py-2.5 text-sm"
                    >
                        <Download size={16} /> Unduh CSV transaksi
                    </button>
                    <button
                        type="button"
                        onClick={() => downloadFile(`jurnalku-backup-${dateKey(today)}.json`, JSON.stringify({ user, tasks, transactions, notes, budgets, goals }, null, 2), 'application/json')}
                        className="btn-ghost px-4 py-2.5 text-sm"
                    >
                        <Download size={16} /> Unduh backup JSON
                    </button>
                </div>
            </section>
        </div>
    );
}

function GoalsPage({ goals, onSaveGoal, onAdjustGoal, onDeleteGoal }) {
    const [modalMode, setModalMode] = useState(null);
    const [activeGoal, setActiveGoal] = useState(null);
    const [title, setTitle] = useState('');
    const [targetAmount, setTargetAmount] = useState('');
    const [targetDate, setTargetDate] = useState('');
    const [amount, setAmount] = useState('');
    const [error, setError] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const closeModal = () => setModalMode(null);

    const openCreate = () => {
        setTitle('');
        setTargetAmount('');
        setTargetDate('');
        setError('');
        setActiveGoal(null);
        setModalMode('create');
    };

    const openEdit = (goal) => {
        setTitle(goal.title);
        setTargetAmount(String(goal.targetAmount));
        setTargetDate(goal.targetDate || '');
        setError('');
        setActiveGoal(goal);
        setModalMode('edit');
    };

    const openFund = (goal, mode) => {
        setAmount('');
        setError('');
        setActiveGoal(goal);
        setModalMode(mode);
    };

    const saveGoalForm = async (event) => {
        event.preventDefault();
        setError('');
        setIsSaving(true);
        try {
            await onSaveGoal(activeGoal?.id || null, {
                title: title.trim(),
                target_amount: Number(targetAmount),
                target_date: targetDate || null,
            });
            closeModal();
        } catch (err) {
            setError(Object.values(err.errors || {}).flat()[0] || err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const saveFund = async (event) => {
        event.preventDefault();
        const value = Number(amount);
        if (modalMode === 'withdraw' && value > activeGoal.savedAmount) {
            setError('Jumlah melebihi dana yang tersimpan.');
            return;
        }
        setError('');
        setIsSaving(true);
        try {
            const next = modalMode === 'fund'
                ? activeGoal.savedAmount + value
                : Math.max(0, activeGoal.savedAmount - value);
            await onAdjustGoal(activeGoal, next);
            closeModal();
        } catch (err) {
            setError(Object.values(err.errors || {}).flat()[0] || err.message);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div>
            <PageIntro title="Tabungan" text="Kumpulkan sedikit demi sedikit untuk hal besar." action="Tambah target" onAction={openCreate} />
            {goals.length ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {goals.map((goal) => {
                        const percent = goal.targetAmount > 0 ? Math.round((goal.savedAmount / goal.targetAmount) * 100) : 0;
                        const reached = goal.savedAmount >= goal.targetAmount;
                        return (
                            <article key={goal.id} className="card group relative p-5 sm:p-6">
                                <div className="mb-4 flex items-start justify-between gap-2">
                                    <div className="icon-chip chip-accent h-10 w-10"><PiggyBank size={18} /></div>
                                    <div className="flex items-center gap-0.5">
                                        <button type="button" aria-label={`Ubah target ${goal.title}`} onClick={() => openEdit(goal)} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-500/10"><Pencil size={15} /></button>
                                        <button type="button" aria-label={`Hapus target ${goal.title}`} onClick={() => onDeleteGoal(goal.id)} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"><Trash2 size={15} /></button>
                                    </div>
                                </div>
                                <h2 className="font-display font-extrabold tracking-tight theme-text">{goal.title}</h2>
                                {goal.targetDate && <p className="mt-1 text-xs theme-text-muted">Target {formatDate(goal.targetDate, { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
                                <p className="mt-3 font-display text-xl font-extrabold tracking-tight theme-text">{formatRupiah(goal.savedAmount)} <span className="text-sm font-bold theme-text-muted">dari {formatRupiah(goal.targetAmount)}</span></p>
                                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-500/10">
                                    <div className="bar-accent h-full rounded-full transition-all" style={{ width: `${Math.min(100, percent)}%` }} />
                                </div>
                                <p className={`mt-2 text-xs ${reached ? 'font-semibold text-emerald-600 dark:text-emerald-400' : 'theme-text-muted'}`}>
                                    {reached ? `Tercapai · ${percent}%` : `Kurang ${formatRupiah(goal.targetAmount - goal.savedAmount)} · ${percent}%`}
                                </p>
                                <div className="mt-4 flex gap-2">
                                    <button type="button" onClick={() => openFund(goal, 'fund')} className="btn-primary flex-1 px-3 py-2 text-xs">Tambah dana</button>
                                    <button type="button" disabled={goal.savedAmount <= 0} onClick={() => openFund(goal, 'withdraw')} className="btn-ghost flex-1 px-3 py-2 text-xs disabled:opacity-50">Tarik dana</button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            ) : (
                <div className="card p-10"><EmptyState icon={PiggyBank} text="Belum ada target tabungan. Mulai dari satu hal yang ingin kamu wujudkan." /></div>
            )}

            <Modal
                isOpen={modalMode === 'create' || modalMode === 'edit'}
                onClose={closeModal}
                title={modalMode === 'edit' ? 'Ubah target tabungan' : 'Tambah target tabungan'}
                description="Tentukan apa yang ingin kamu kumpulkan dan berapa targetnya."
                maxWidth="sm"
            >
                <form onSubmit={saveGoalForm} className="space-y-4">
                    <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                        Nama target
                        <input autoFocus required maxLength="160" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Contoh: Dana darurat" className="field px-3.5 py-3 text-sm font-normal" />
                    </label>
                    <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                        Target (Rp)
                        <input type="number" inputMode="numeric" min="1" step="1" required value={targetAmount} onChange={(event) => setTargetAmount(event.target.value)} placeholder="0" className="field px-3.5 py-3 text-sm font-normal" />
                    </label>
                    <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                        Tanggal target (opsional)
                        <input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} className="field px-3.5 py-3 text-sm font-normal" />
                    </label>
                    {error && <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" disabled={isSaving} onClick={closeModal} className="btn-ghost px-4 py-2.5 text-sm">Batal</button>
                        <button type="submit" disabled={isSaving} className="btn-primary px-5 py-2.5 text-sm">{isSaving ? 'Menyimpan...' : 'Simpan'}</button>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={modalMode === 'fund' || modalMode === 'withdraw'}
                onClose={closeModal}
                title={modalMode === 'fund' ? 'Tambah dana' : 'Tarik dana'}
                description={`${activeGoal?.title || ''} · Dana tabungan tidak tercatat sebagai transaksi keuangan.`}
                maxWidth="sm"
            >
                <form onSubmit={saveFund} className="space-y-4">
                    <label className="block space-y-1.5 text-xs font-semibold theme-text-secondary">
                        Jumlah (Rp)
                        <input type="number" inputMode="numeric" min="1" step="1" required autoFocus value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" className="field px-3.5 py-3 text-sm font-normal" />
                    </label>
                    {activeGoal && <p className="text-xs theme-text-muted">Tersimpan saat ini: {formatRupiah(activeGoal.savedAmount)}</p>}
                    {error && <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" disabled={isSaving} onClick={closeModal} className="btn-ghost px-4 py-2.5 text-sm">Batal</button>
                        <button type="submit" disabled={isSaving} className="btn-primary px-5 py-2.5 text-sm">{isSaving ? 'Menyimpan...' : 'Simpan'}</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}

function CalendarPage({ tasks, transactions, notes, onToggle, onEdit, onRemoveTask, onRemoveTransaction, onRemoveNote }) {
    const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });
    const [selected, setSelected] = useState(dateKey(today));

    const markers = useMemo(() => {
        const map = {};
        const add = (key, kind) => {
            if (!map[key]) map[key] = new Set();
            map[key].add(kind);
        };
        transactions.forEach((item) => add(item.date, item.type === 'income' ? 'income' : 'expense'));
        tasks.forEach((task) => { if (task.dueDate) add(task.dueDate, 'task'); });
        notes.forEach((note) => add(note.date, 'note'));
        return map;
    }, [transactions, tasks, notes]);

    const first = new Date(view.year, view.month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
    const cells = [...Array(startOffset).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
    const keyFor = (day) => dateKey(new Date(view.year, view.month, day));
    const monthKeyValue = `${view.year}-${String(view.month + 1).padStart(2, '0')}`;
    const isCurrentMonth = view.year === today.getFullYear() && view.month === today.getMonth();
    const shiftMonth = (delta) => setView((current) => {
        const next = new Date(current.year, current.month + delta, 1);
        return { year: next.getFullYear(), month: next.getMonth() };
    });

    const dayTasks = tasks.filter((task) => task.dueDate === selected);
    const dayTransactions = transactions.filter((item) => item.date === selected);
    const dayNotes = notes.filter((note) => note.date === selected);
    const isEmptyDay = dayTasks.length === 0 && dayTransactions.length === 0 && dayNotes.length === 0;

    return (
        <div>
            <PageIntro title="Kalender" text="Lihat harimu dalam satu pandangan." />
            <section className="card p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-lg font-extrabold tracking-tight theme-text">{monthLabel(monthKeyValue)}</h2>
                    <div className="flex items-center gap-2">
                        <button type="button" onClick={() => shiftMonth(-1)} aria-label="Bulan sebelumnya" className="rounded-xl p-2 theme-text-muted theme-surface-hover"><ChevronLeft size={18} /></button>
                        <button type="button" disabled={isCurrentMonth && selected === dateKey(today)} onClick={() => { setView({ year: today.getFullYear(), month: today.getMonth() }); setSelected(dateKey(today)); }} className="btn-ghost px-3 py-2 text-xs disabled:opacity-50">Hari ini</button>
                        <button type="button" onClick={() => shiftMonth(1)} aria-label="Bulan berikutnya" className="rounded-xl p-2 theme-text-muted theme-surface-hover"><ChevronRight size={18} /></button>
                    </div>
                </div>
                <div className="mb-2 grid grid-cols-7 gap-1">
                    {weekdayLabels.map((label) => (
                        <div key={label} className="py-1 text-center text-[11px] font-bold uppercase tracking-wide theme-text-muted">{label}</div>
                    ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                    {cells.map((day, index) => {
                        if (day === null) return <div key={`blank-${index}`} />;
                        const key = keyFor(day);
                        const kinds = markers[key] || new Set();
                        const isToday = key === dateKey(today);
                        const isSelected = key === selected;
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setSelected(key)}
                                aria-label={`Lihat ${formatDate(key, { day: 'numeric', month: 'long', year: 'numeric' })}`}
                                aria-pressed={isSelected}
                                className={`flex min-h-[60px] flex-col items-center gap-1 rounded-xl px-1 py-2 transition theme-surface-hover sm:min-h-[72px] ${isSelected ? 'accent-bg-soft' : ''} ${isToday ? 'ring-1 ring-[var(--accent)]' : ''}`}
                            >
                                <span className={`text-sm font-semibold leading-none ${isToday ? 'accent-text font-extrabold' : 'theme-text'}`}>{day}</span>
                                <span className="flex h-1.5 items-center justify-center gap-1">
                                    {kinds.has('income') && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
                                    {kinds.has('expense') && <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />}
                                    {kinds.has('task') && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />}
                                    {kinds.has('note') && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
                                </span>
                            </button>
                        );
                    })}
                </div>
                <div className="mt-5 flex flex-wrap justify-center gap-4 text-xs theme-text-secondary">
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" />Pemasukan</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-400" />Pengeluaran</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />Tugas</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" />Catatan</span>
                </div>
            </section>

            <section className="card mt-6 p-5 sm:p-6">
                <SectionHeading title={formatDate(selected, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
                {isEmptyDay ? (
                    <EmptyState icon={CalendarDays} text="Tidak ada kegiatan di hari ini." />
                ) : (
                    <div className="space-y-5">
                        {dayTasks.length > 0 && (
                            <div>
                                <p className="mb-2 text-xs font-bold theme-text-secondary">Tugas</p>
                                <div className="space-y-1">
                                    {dayTasks.map((task) => <TaskRow key={task.id} task={task} onToggle={onToggle} onRemove={onRemoveTask} onEdit={onEdit} />)}
                                </div>
                            </div>
                        )}
                        {dayTransactions.length > 0 && (
                            <div>
                                <p className="mb-2 text-xs font-bold theme-text-secondary">Transaksi</p>
                                <div className="space-y-1">
                                    {dayTransactions.map((item) => <TransactionRow key={item.id} item={item} onRemove={onRemoveTransaction} onEdit={onEdit} />)}
                                </div>
                            </div>
                        )}
                        {dayNotes.length > 0 && (
                            <div>
                                <p className="mb-2 text-xs font-bold theme-text-secondary">Catatan</p>
                                <div className="space-y-2">
                                    {dayNotes.map((note) => (
                                        <div key={note.id} className="group flex items-start gap-3 rounded-2xl px-2.5 py-2 transition theme-surface-hover">
                                            <div className="icon-chip chip-accent mt-0.5 h-9 w-9"><BookOpen size={16} /></div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-semibold theme-text">{note.title}</p>
                                                <NoteBody note={note} className="mt-0.5" collapsible />
                                            </div>
                                            <div className="flex shrink-0 items-center gap-0.5">
                                                <button type="button" aria-label={`Ubah catatan ${note.title}`} onClick={() => onEdit('note', note)} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-500/10"><Pencil size={15} /></button>
                                                <button type="button" aria-label={`Hapus catatan ${note.title}`} onClick={() => onRemoveNote(note.id)} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"><Trash2 size={15} /></button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </section>
        </div>
    );
}

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="auth-loading">
                    <p role="alert">Ada yang tidak beres saat menampilkan halaman ini. Datamu aman, coba muat ulang ya.</p>
                    <button type="button" onClick={() => window.location.reload()} className="auth-retry">Muat ulang</button>
                </div>
            );
        }
        return this.props.children;
    }
}

function Root() {
    return <ErrorBoundary><ThemeProvider><App /></ThemeProvider></ErrorBoundary>;
}

createRoot(document.getElementById('root')).render(<Root />);
