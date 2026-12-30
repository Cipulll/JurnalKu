import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

// Cukup dua tema: Terang & Gelap.
export const THEME_OPTIONS = [
    {
        id: 'light',
        name: 'Terang',
        description: 'Bersih dan nyaman untuk siang hari',
        category: 'light',
        bgPreview: '#f2f4f3',
        surfacePreview: '#ffffff',
        accentColor: '#047857',
        textColor: '#131a15',
    },
    {
        id: 'dark',
        name: 'Gelap',
        description: 'Sejuk dan lembut untuk malam hari',
        category: 'dark',
        bgPreview: '#0b1120',
        surfacePreview: '#17233c',
        accentColor: '#34d399',
        textColor: '#f1f5f9',
    },
];

// Tema lama apa pun dipetakan: varian gelap -> Gelap, sisanya -> Terang.
const normalizeTheme = (value) => (value && value.startsWith('dark') ? 'dark' : 'light');

export const ThemeProvider = ({ children }) => {
    const [theme, setThemeState] = useState(() => normalizeTheme(localStorage.getItem('jurnalku_theme')));

    const setTheme = (newTheme) => {
        const normalized = normalizeTheme(newTheme);
        setThemeState(normalized);
        localStorage.setItem('jurnalku_theme', normalized);
    };

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.classList.toggle('dark', theme === 'dark');
        document.querySelector('meta[name="theme-color"]')
            ?.setAttribute('content', theme === 'dark' ? '#0a0a0b' : '#f4f4f5');
        // Simpan hasil migrasi tema lama agar konsisten kunjungan berikutnya.
        localStorage.setItem('jurnalku_theme', theme);
    }, [theme]);

    const isDark = theme === 'dark';

    return (
        <ThemeContext.Provider value={{ theme, setTheme, themes: THEME_OPTIONS, isDark }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
