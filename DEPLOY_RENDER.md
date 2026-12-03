# Deploy JurnalKu ke Render (gratis)

File deploy Render sudah disiapkan: `render.yaml` (Blueprint), plus
`Dockerfile` dan `docker-entrypoint.sh` yang sudah ada di repo.
Entrypoint menjalankan `php artisan migrate --force` setiap start,
jadi tabel dibuat otomatis di Postgres.

## 1. Push file ini ke GitHub

```bash
git add render.yaml DEPLOY_RENDER.md
git commit -m "Add Render Blueprint (free web + Postgres)"
git push origin main
```

## 2. Buat Blueprint di Render

1. Buka https://dashboard.render.com → New → Blueprint
2. Hubungkan GitHub dan pilih repo `Cipulll/JurnalKu`, branch `main`
3. Render membaca `render.yaml` dan menampilkan 2 resource:
   - Web service `jurnalku` (Docker, plan free)
   - Database `jurnalku-db` (Postgres, plan free)
4. Isi nilai yang diminta Render (ditandai `sync: false` di `render.yaml`):
   - `APP_KEY`: `base64:K97xO9YooKqBq42CMdNwN+jqgiRHwROzKR50XMgPAyg=`
     (key yang sama seperti untuk Railway — jangan commit ke Git,
     isi hanya di Render)
   - `APP_URL`: isi setelah Render memberi domain, mis.
     `https://jurnalku.onrender.com` — lalu redeploy sekali.
     Kalau nama service sudah dipakai orang lain, Render akan memberi
     nama domain yang berbeda; pakai domain yang muncul di dashboard.
5. Klik Deploy Blueprint, tunggu build selesai
   (composer install, npm ci, npm run build dari Dockerfile).

## 3. Cek

- Buka domain Render, buat akun baru di halaman login JurnalKu.
- Tugas, transaksi, dan jurnal tersimpan di Postgres `jurnalku-db`.

## Batasan free tier (perlu diketahui)

- Web service gratis tidur setelah 15 menit tanpa traffic, bangun
  lagi sekitar semenit saat ada yang membuka.
- Postgres gratis di Render habis setelah 30 hari.
  Untuk jangka panjang: buat Postgres gratis di Neon / Supabase,
  lalu di Render ubah `DB_URL` ke connection string Neon/Supabase
  dan redeploy. `DB_CONNECTION` tetap `pgsql`.
- Disk web service gratis bersifat ephemeral — jangan pakai SQLite
  di Render, pakai Postgres seperti di `render.yaml` ini.
