# Deploy JurnalKu ke Vercel (PHP + Postgres eksternal)

Vercel tidak menjalankan PHP secara bawaan dan tidak menyediakan
Postgres di proyek ini, jadi deploy Laravel di Vercel memakai
runtime PHP komunitas dan database Postgres eksternal.

## File yang ditambahkan

- `api/index.php` — entry point serverless Vercel, meneruskan request
  ke `public/index.php` Laravel.
- `vercel.json` — fungsi `api/index.php` dengan runtime
  `vercel-php@0.7.0`, route `/build/*` ke aset Vite di `public/build`,
  dan semua route lain ke `api/index.php`. `VIEW_COMPILED_PATH=/tmp`
  karena filesystem Vercel read-only kecuali `/tmp`.
- `.vercelignore` — mengecualikan file Docker/Render dan log.

## 1. Buat Postgres gratis di Neon

1. Daftar di https://neon.tech (pakai GitHub, tanpa kartu untuk free tier).
2. Buat project baru, database `jurnalku`.
3. Salin connection string Postgres (format
   `postgresql://user:password@host.neon.tech/dbname?sslmode=require`).

## 2. Set environment variables di Vercel

Proyek Vercel yang sudah ada: `jurnal-ku`, tim Syaiful,
https://jurnal-ku.vercel.app/

Di Vercel Dashboard > jurnal-ku > Settings > Environment Variables,
isi untuk Production:

- `APP_NAME=JurnalKu`
- `APP_ENV=production`
- `APP_DEBUG=false`
- `APP_KEY=base64:K97xO9YooKqBq42CMdNwN+jqgiRHwROzKR50XMgPAyg=`
- `APP_URL=https://jurnal-ku.vercel.app`
- `APP_LOCALE=id`
- `APP_FALLBACK_LOCALE=id`
- `DB_CONNECTION=pgsql`
- `DB_URL=<connection string Neon>`
- `SESSION_DRIVER=database`
- `SESSION_LIFETIME=120`
- `CACHE_STORE=database`
- `QUEUE_CONNECTION=database`
- `LOG_CHANNEL=stderr`
- `LOG_LEVEL=warning`
- `VIEW_COMPILED_PATH=/tmp`

## 3. Migrasi database

Setelah env var terisi, jalankan migrasi sekali terhadap database
Neon, mis. dari mesin yang punya PHP + akses ke repo:

```bash
DB_URL='<connection string Neon>' php artisan migrate --force
```

atau jalankan migrate sebagai bagian dari build Vercel bila
build environment sudah punya `DB_URL`.

## 4. Deploy ulang dan cek

Push file di atas ke GitHub, Vercel akan redeploy otomatis.
Buka https://jurnal-ku.vercel.app/ — halaman login / buat akun
JurnalKu harus terbuka. Kalau masih 404, periksa log build
dan log runtime di Vercel Dashboard.

## Batasan

- Filesystem Vercel read-only kecuali `/tmp`: tidak ada upload file
  lokal yang bertahan, dan tidak ada queue worker / scheduler.
- Session dan cache memakai database, jadi tabel `sessions`,
  `cache`, dan `jobs` harus ada setelah migrasi.
