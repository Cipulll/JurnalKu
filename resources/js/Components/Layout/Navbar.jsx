import React from 'react';
import { Menu } from 'lucide-react';

// Bilah atas hanya untuk layar kecil: tombol menu + judul halaman.
// Di desktop sidebar yang memegang navigasi, konten langsung mulai.
export const Navbar = ({ title, onMenuClick }) => (
    <header className="navbar sticky top-0 z-30 flex items-center gap-2 px-3 py-2 lg:hidden">
        <button type="button" aria-label="Buka menu" onClick={onMenuClick} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md theme-text-secondary theme-surface-hover">
            <Menu size={19} />
        </button>
        <h2 className="truncate text-sm font-semibold theme-text">{title}</h2>
    </header>
);
