<!doctype html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="theme-color" content="#f4f4f5">
    <meta name="description" content="JurnalKu, ruang pribadi untuk mengelola tugas, keuangan, dan catatan harian.">
    <title>JurnalKu — Productivity & Finance Hub</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    @php
        // Baca hash aset dari manifest hasil build agar tidak pernah basi
        // (hash berubah antar-build di Vercel). Fallback: hash terakhir diketahui.
        $manifestPath = public_path('build/manifest.json');
        $entry = [];
        if (is_file($manifestPath)) {
            $manifest = json_decode((string) file_get_contents($manifestPath), true);
            $entry = $manifest['resources/js/app.jsx'] ?? [];
        }
        $jsFile = $entry['file'] ?? 'assets/app-C_ENQtrq.js';
        $cssFile = $entry['css'][0] ?? 'assets/app-DtdTnOx5.css';
    @endphp
    <link rel="stylesheet" href="/build/{{ $cssFile }}">
    <script type="module" src="/build/{{ $jsFile }}"></script>
</head>
<body>
    <div id="root"></div>
</body>
</html>
