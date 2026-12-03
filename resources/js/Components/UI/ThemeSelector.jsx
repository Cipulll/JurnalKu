import React, { useState } from 'react';
import { useTheme } from '../../Contexts/ThemeContext';
import { Modal } from './Modal';
import { Palette, Check, Sun, Moon } from 'lucide-react';
import { cn } from '../../Services/formatters';

export const ThemeSelector = () => {
    const { theme, setTheme, themes, isDark } = useTheme();
    const [isOpen, setIsOpen] = useState(false);

    const activeThemeObj = themes.find((t) => t.id === theme) || themes[0];

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold theme-border theme-surface theme-surface-hover transition-all"
                title="Ganti Tema & Warna Latar"
            >
                <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/10 shadow-sm"
                    style={{ backgroundColor: activeThemeObj.accentColor }}
                />
                <span className="hidden theme-text sm:inline">{activeThemeObj.name}</span>
                <Palette className="h-3.5 w-3.5 theme-text-muted" />
            </button>

            <Modal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                title="Pilih Tema & Warna Latar Belakang"
                description="Sesuaikan tampilan JurnalKu agar sejuk, rapi, dan paling nyaman di mata Anda."
                maxWidth="md"
            >
                <div className="space-y-5 pt-1">
                    {/* Light Themes Section */}
                    <div>
                        <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-amber-600">
                            <Sun className="h-3.5 w-3.5" />
                            <span>Tema Terang & Hangat (Eye Comfort)</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                            {themes.filter((t) => t.category === 'light').map((t) => {
                                const isSelected = theme === t.id;
                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => {
                                            setTheme(t.id);
                                            setIsOpen(false);
                                        }}
                                        className={cn(
                                            'card-hover relative flex flex-col justify-between gap-2 rounded-2xl border p-3 text-left transition-all theme-surface theme-border',
                                            isSelected && 'theme-option-selected'
                                        )}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex min-w-0 items-center gap-2">
                                                <span
                                                    className="h-5 w-5 shrink-0 rounded-full border border-black/15 shadow-inner"
                                                    style={{ backgroundColor: t.bgPreview }}
                                                />
                                                <span className="truncate text-xs font-bold theme-text">{t.name}</span>
                                            </div>
                                            {isSelected && <Check className="h-4 w-4 shrink-0 accent-text" />}
                                        </div>
                                        <p className="line-clamp-1 text-[10px] theme-text-muted">{t.description}</p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Dark Themes Section */}
                    <div className="border-t pt-4 theme-border">
                        <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-sky-500">
                            <Moon className="h-3.5 w-3.5" />
                            <span>Tema Gelap / Dark Mode</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                            {themes.filter((t) => t.category === 'dark').map((t) => {
                                const isSelected = theme === t.id;
                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => {
                                            setTheme(t.id);
                                            setIsOpen(false);
                                        }}
                                        className={cn(
                                            'card-hover relative flex flex-col justify-between gap-2 rounded-2xl border border-slate-700 bg-slate-900 p-3 text-left transition-all hover:border-slate-500',
                                            isSelected && 'theme-option-selected'
                                        )}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex min-w-0 items-center gap-2">
                                                <span
                                                    className="h-5 w-5 shrink-0 rounded-full border border-white/20 shadow-inner"
                                                    style={{ backgroundColor: t.bgPreview }}
                                                />
                                                <span className="truncate text-xs font-bold text-white">{t.name}</span>
                                            </div>
                                            {isSelected && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
                                        </div>
                                        <p className="line-clamp-1 text-[10px] text-slate-400">{t.description}</p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </Modal>
        </>
    );
};
