import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export const THEME_OPTIONS = [
    {
        id: 'light',
        name: 'Pure Clean',
        description: 'Terang modern & nyaman untuk siang hari',
        category: 'light',
        bgPreview: '#f6f7f5',
        surfacePreview: '#ffffff',
        accentColor: '#059669',
        textColor: '#0f172a',
    },
    {
        id: 'warm',
        name: 'Warm Paper (Krem)',
        description: 'Paling lembut di mata, ala buku catatan Notion',
        category: 'light',
        bgPreview: '#faf8f2',
        surfacePreview: '#fffdf8',
        accentColor: '#047857',
        textColor: '#292524',
    },
    {
        id: 'sage',
        name: 'Soft Sage (Mint)',
        description: 'Nuansa hijau sage sejuk & menenangkan pikiran',
        category: 'light',
        bgPreview: '#eff4f0',
        surfacePreview: '#ffffff',
        accentColor: '#059669',
        textColor: '#1c2e24',
    },
    {
        id: 'lavender',
        name: 'Soft Lavender',
        description: 'Pastel lembut berkarakter modern elegan',
        category: 'light',
        bgPreview: '#f6f5fa',
        surfacePreview: '#ffffff',
        accentColor: '#7c3aed',
        textColor: '#241c30',
    },
    {
        id: 'dark-slate',
        name: 'Midnight Slate',
        description: 'Dark mode seimbang dengan saturasi lembut',
        category: 'dark',
        bgPreview: '#0a0f1d',
        surfacePreview: '#111a2e',
        accentColor: '#34d399',
        textColor: '#f8fafc',
    },
    {
        id: 'dark-forest',
        name: 'Nordic Forest',
        description: 'Gelap bernuansa emerald alami untuk malam',
        category: 'dark',
        bgPreview: '#06130d',
        surfacePreview: '#0d2118',
        accentColor: '#34d399',
        textColor: '#ecfdf5',
    },
    {
        id: 'dark-oled',
        name: 'Jet Black OLED',
        description: 'Kontras maksimal hitam murni hemat daya',
        category: 'dark',
        bgPreview: '#000000',
        surfacePreview: '#121212',
        accentColor: '#34d399',
        textColor: '#ffffff',
    },
];

export const ThemeProvider = ({ children }) => {
    // Default to 'light' (or 'warm') which is universally loved and clean
    const [theme, setThemeState] = useState(() => {
        return localStorage.getItem('jurnalku_theme') || 'warm';
    });

    const setTheme = (newTheme) => {
        setThemeState(newTheme);
        localStorage.setItem('jurnalku_theme', newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);

        if (newTheme.startsWith('dark-')) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        if (theme.startsWith('dark-')) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [theme]);

    const isDark = theme.startsWith('dark-');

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
