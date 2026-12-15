import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, CheckSquare, Eye, EyeOff, Sparkles, Wallet } from 'lucide-react';
import { api } from '../../Services/api';

const showcaseFeatures = [
    { icon: CheckSquare, title: 'Tugas yang tertata', text: 'Satu hal kecil setiap hari, tanpa rasa bersalah.' },
    { icon: Wallet, title: 'Uang yang terpantau', text: 'Pemasukan dan pengeluaran tercatat rapi.' },
    { icon: BookOpen, title: 'Jurnal yang jujur', text: 'Ruang aman untuk pikiran dan momen berharga.' },
];

export const AuthPage = ({ onAuthenticated, notice = '' }) => {
    const [mode, setMode] = useState('login');
    const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' });
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const isRegistering = mode === 'register';

    const submit = async (event) => {
        event.preventDefault();
        if (isSubmitting) return;
        setError('');
        setIsSubmitting(true);

        try {
            const credentials = isRegistering
                ? form
                : { email: form.email, password: form.password };
            if (isRegistering) {
                await api.register(credentials);
            } else {
                await api.login(credentials);
            }
            await onAuthenticated();
        } catch (requestError) {
            const validationMessage = Object.values(requestError.errors || {}).flat()[0];
            setError(validationMessage || requestError.message || 'Tidak dapat memproses permintaan.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="auth-page">
            <div className="auth-shell animate-fade-up">
                <aside className="auth-showcase" aria-hidden="true">
                    <div>
                        <h2>Satu tempat untuk tugas, uang, dan jurnalmu.</h2>
                        <p>JurnalKu menemanimu pelan-pelan — mencatat tanpa menghakimi, mengingatkan tanpa menekan.</p>
                        <ul className="auth-showcase-list">
                            {showcaseFeatures.map(({ icon: Icon, title, text }) => (
                                <li key={title}>
                                    <span className="icon-chip"><Icon size={18} /></span>
                                    <span>
                                        <strong>{title}</strong>
                                        <span>{text}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <p className="auth-showcase-quote">“Pelan-pelan saja. Kemajuan kecil yang konsisten lebih berarti daripada rencana besar yang tak dimulai.”</p>
                </aside>

                <section className="auth-card">
                    <div className="auth-brand">
                        <div className="auth-logo"><Sparkles size={21} /></div>
                        <div>
                            <p className="auth-brand-name">Jurnal<span>Ku</span></p>
                            <p className="auth-brand-tagline">Ruang kecil untuk bertumbuh</p>
                        </div>
                    </div>

                    <div className="auth-intro">
                        <div className="auth-eyebrow"><BookOpen size={14} /> Catatanmu, tetap milikmu</div>
                        <h1>{isRegistering ? 'Mulai dari sini.' : 'Senang melihatmu lagi.'}</h1>
                        <p>{isRegistering ? 'Buat akun untuk menjaga tugas, keuangan, dan jurnalmu tetap tersimpan.' : 'Masuk untuk melanjutkan perjalananmu.'}</p>
                    </div>

                    {notice && !error && <p role="status" className="auth-notice">{notice}</p>}

                    <form onSubmit={submit} className="auth-form">
                        {isRegistering && (
                            <label>
                                Nama
                                <input
                                    autoComplete="name"
                                    required
                                    maxLength="100"
                                    value={form.name}
                                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                                    placeholder="Nama kamu"
                                />
                            </label>
                        )}
                        <label>
                            Email
                            <input
                                type="email"
                                autoComplete="email"
                                required
                                value={form.email}
                                onChange={(event) => setForm({ ...form, email: event.target.value })}
                                placeholder="nama@email.com"
                            />
                        </label>
                        <label>
                            Kata sandi
                            <span className="password-field">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                autoComplete={isRegistering ? 'new-password' : 'current-password'}
                                required
                                minLength="8"
                                value={form.password}
                                onChange={(event) => setForm({ ...form, password: event.target.value })}
                                placeholder="Minimal 8 karakter"
                            />
                                <button type="button" className="password-toggle" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </span>
                        </label>
                        {isRegistering && (
                            <label>
                                Ulangi kata sandi
                                <span className="password-field">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    required
                                    minLength="8"
                                    value={form.password_confirmation}
                                    onChange={(event) => setForm({ ...form, password_confirmation: event.target.value })}
                                    placeholder="Ketik ulang kata sandi"
                                />
                                    <button type="button" className="password-toggle" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </span>
                            </label>
                        )}

                        {error && <p role="alert" className="auth-error">{error}</p>}

                        <button type="submit" disabled={isSubmitting} className="auth-submit">
                            {isSubmitting ? 'Mohon tunggu...' : isRegistering ? 'Buat akun' : 'Masuk'}
                            {!isSubmitting && <ArrowRight size={16} />}
                        </button>
                    </form>

                    <p className="auth-switch">
                        {isRegistering ? 'Sudah punya akun?' : 'Belum punya akun?'}
                        <button type="button" onClick={() => { setMode(isRegistering ? 'login' : 'register'); setError(''); }}>
                            {isRegistering ? 'Masuk' : 'Buat akun'}
                        </button>
                    </p>

                    <div className="auth-privacy"><CheckCircle2 size={14} /> Data akun dipisahkan dan dilindungi kata sandi.</div>
                </section>
            </div>
            <p className="auth-footer">Satu tempat yang tenang untuk mengatur hal-hal penting.</p>
        </main>
    );
};
