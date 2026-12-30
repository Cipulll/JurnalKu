<!doctype html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="theme-color" content="#f4f4f5">
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%2318181b'/%3E%3Ctext x='32' y='44' font-family='Arial,sans-serif' font-size='34' font-weight='800' fill='%23ffffff' text-anchor='middle'%3EJ%3C/text%3E%3C/svg%3E">
    <script>
        // Terapkan tema tersimpan sebelum cat pertama agar tidak ada
        // kedipan terang saat tema Gelap dipilih.
        try {
            var savedTheme = localStorage.getItem('jurnalku_theme');
            if (savedTheme && savedTheme.indexOf('dark') === 0) {
                document.documentElement.setAttribute('data-theme', 'dark');
                document.documentElement.classList.add('dark');
                document.querySelector('meta[name="theme-color"]').setAttribute('content', '#0a0a0b');
            }
        } catch (e) { /* localStorage tidak tersedia: pakai Terang */ }
    </script>
    <meta name="description" content="JurnalKu, ruang pribadi untuk mengelola tugas, keuangan, dan catatan harian.">
    <title>JurnalKu — Productivity & Finance Hub</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap">
    @php
        // Baca hash aset dari manifest hasil build agar tidak pernah basi
        // (hash berubah antar-build di Vercel). Fallback: hash terakhir diketahui.
        $manifestPath = public_path('build/manifest.json');
        $entry = [];
        if (is_file($manifestPath)) {
            $manifest = json_decode((string) file_get_contents($manifestPath), true);
            $entry = $manifest['resources/js/app.jsx'] ?? [];
        }
        $jsFile = $entry['file'] ?? 'assets/app-CAVgywkp.js';
        $cssFile = $entry['css'][0] ?? 'assets/app-Ce7X-pmE.css';
    @endphp
    <link rel="stylesheet" href="/build/{{ $cssFile }}">
    <script type="module" src="/build/{{ $jsFile }}"></script>
</head>
<body>
    <div id="root"></div>
</body>
</html>
