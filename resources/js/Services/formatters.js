export const cn = (...classes) => classes.filter(Boolean).join(' ');

export const formatRupiah = (value) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value || 0);

export const formatDate = (value, options = { dateStyle: 'long' }) => {
    // 'YYYY-MM-DD' diurai sebagai tanggal lokal, bukan UTC, agar harinya
    // tidak bergeser di zona waktu mana pun.
    const match = typeof value === 'string' && value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const date = match
        ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
        : new Date(value);
    return new Intl.DateTimeFormat('id-ID', options).format(date);
};
