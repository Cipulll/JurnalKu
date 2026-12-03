import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export const THEME_OPTIONS = [
    {
        id: 'light',
        name: 'Pure Clean',
        description: 'Terang modern & nyaman untuk siang hari',
        category: 'light',
        bgPreview: '#f2f4f3',
        surfacePreview: '#ffffff',
        accentColor: '#047857',
        textColor: '#131a15',
    },
    {
        id: 'warm',
        name: 'Warm Paper (Krem)',
        description: 'Paling lembut di mata, ala buku catatan Notion',
        category: 'light',
        bgPreview: '#f7f1e3',
        surfacePreview: '#fffdf6',
        accentColor: '#047857',
        textColor: '#292524',
    },
    {
        id: 'sage',
        name: 'Soft Sage (Mint)',
        description: 'Nuansa hijau sage sejuk & menenangkan pikiran',
        category: 'light',
        bgPreview: '#e8eee8',
        surfacePreview: '#f5f8f5',
        accentColor: '#046c4e',
        textColor: '#16261b',
    },
    {
        id: 'lavender',
        name: 'Soft Lavender',
        description: 'Pastel lembut berkarakter modern elegan',
        category: 'light',
        bgPreview: '#eae5f7',
        surfacePreview: '#f8f6fd',
        accentColor: '#7c3aed',
        textColor: '#221a33',
    },
    {
        id: 'dark-slate',
        name: 'Midnight Slate',
        description: 'Dark mode seimbang dengan saturasi lembut',
        category: 'dark',
        bgPreview: '#0b1120',
        surfacePreview: '#17233c',
        accentColor: '#34d399',
        textColor: '#f1f5f9',
    },
    {
        id: 'dark-forest',
        name: 'Nordic Forest',
        description: 'Gelap bernuansa emerald alami untuk malam',
        category: 'dark',
        bgPreview: '#081a10',
        surfacePreview: '#123324',
        accentColor: '#34d399',
        textColor: '#ecfdf5',
    },
    {
        id: 'dark-oled',
        name: 'Jet Black OLED',
        description: 'Kontras maksimal hitam murni hemat daya',
        category: 'dark',
        bgPreview: '#000000',
        surfacePreview: '#171717',
        accentColor: '#34d399',
        textColor: '#fafafa',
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
