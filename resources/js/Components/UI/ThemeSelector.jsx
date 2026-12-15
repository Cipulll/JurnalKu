import React from 'react';
import { useTheme } from '../../Contexts/ThemeContext';
import { Sun, Moon } from 'lucide-react';
import { cn } from '../../Services/formatters';

// Pemilih tema sederhana: cukup Terang / Gelap.
export const ThemeSelector = () => {
    const { theme, setTheme, themes } = useTheme();

    return (
        <div
            className="flex items-center gap-1 rounded-full border p-1 theme-border theme-surface"
            role="group"
            aria-label="Pilih tema terang atau gelap"
        >
            {themes.map((t) => {
                const isSelected = theme === t.id;
                const Icon = t.id === 'dark' ? Moon : Sun;
                return (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => setTheme(t.id)}
                        aria-pressed={isSelected}
                        title={`Tema ${t.name}`}
                        className={cn(
                            'flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition-all',
                            isSelected ? 'btn-primary' : 'theme-text-muted theme-surface-hover'
                        )}
                    >
                        <Icon className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{t.name}</span>
                    </button>
                );
            })}
        </div>
    );
};
