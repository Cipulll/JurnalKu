import React from 'react';
import { useTheme } from '../../Contexts/ThemeContext';
import { Sun, Moon } from 'lucide-react';

// Pemilih tema sederhana: cukup Terang / Gelap, aktifnya permukaan lembut.
export const ThemeSelector = () => {
    const { theme, setTheme, themes } = useTheme();

    return (
        <div
            className="seg grid w-full grid-cols-2"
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
                        className="flex items-center justify-center gap-1.5"
                    >
                        <Icon className="h-3.5 w-3.5" />
                        {t.name}
                    </button>
                );
            })}
        </div>
    );
};
