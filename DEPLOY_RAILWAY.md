# Deploy JurnalKu ke Railway

File deploy sudah disiapkan di repo ini: `Dockerfile`, `docker-entrypoint.sh`,
`railway.json`, dan `.dockerignore`.

## 1. Push file ini ke GitHub

```bash
git add Dockerfile docker-entrypoint.sh railway.json .dockerignore DEPLOY_RAILWAY.md
git commit -m "Add Railway deployment (Dockerfile + entrypoint)"
git push origin main
```

> Ganti `main` dengan branch utama repo kamu kalau berbeda.

## 2. Buat project di Railway

1. Buka https://railway.app → New Project → Deploy from GitHub repo
2. Pilih repo `Cipulll/JurnalKu`
3. Railway akan mendeteksi `railway.json` dan build dengan Dockerfile.
   Build menjalankan: `composer install`, `npm ci`, `npm run build`.

## 3. Set environment variables di Railway

Di service JurnalKu → Variables, isi:

```
APP_NAME=JurnalKu
APP_ENV=production
APP_DEBUG=false
APP_URL=https://<domain-yang-diberikan-Railway>
APP_KEY=base64:<isi-dari-key-yang-dibuat-saat-deploy — jangan commit ke Git>
APP_LOCALE=id
APP_FALLBACK_LOCALE=id

DB_CONNECTION=sqlite
DB_DATABASE=/app/database/database.sqlite

SESSION_DRIVER=database
SESSION_LIFETIME=120
CACHE_STORE=database
QUEUE_CONNECTION=database
LOG_CHANNEL=stack
LOG_LEVEL=warning
```

`APP_URL` diisi setelah Railway memberi domain (Settings → Networking →
Generate Domain), lalu redeploy sekali agar URL-nya aktif penuh.

Buat `APP_KEY` baru dengan: `php artisan key:generate --show`
atau `openssl rand -base64 32` lalu tambahkan prefix `base64:`.

## 4. Supaya data tidak hilang saat redeploy (penting)

SQLite disimpan sebagai file. Tanpa Volume, file itu hilang tiap redeploy.

1. Di Railway, service JurnalKu → Settings → Volumes → Add Volume
2. Mount Path: `/app/database`
3. Redeploy.

Entrypoint (`docker-entrypoint.sh`) otomatis membuat file SQLite dan
menjalankan `php artisan migrate --force` setiap kali service start.

## 5. Cek

- Buka domain Railway, buat akun baru di halaman login JurnalKu.
- Tugas, transaksi, dan jurnal tersimpan per akun dan masuk ke SQLite di Volume.

## Troubleshooting

- Build gagal di `npm ci`: pastikan `package-lock.json` di repo sinkron
  dengan `package.json`.
- `APP_KEY` berubah-ubah: jangan biarkan entrypoint yang generate tiap
  deploy — set `APP_KEY` sebagai variable tetap di Railway.
- 500 setelah deploy: cek Logs di Railway, biasanya `APP_KEY` belum di-set
  atau migrasi gagal karena Volume belum dibuat.
