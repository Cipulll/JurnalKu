
# Integrasi WhatsApp — JurnalKu

Dengan integrasi ini, kamu cukup mengirim chat WhatsApp ke nomor bisnis
JurnalKu, dan transaksi keuanganmu tercatat otomatis di database JurnalKu.
Bot akan membalas konfirmasi di WhatsApp.

Contoh:

- `masuk 50000 gaji` → mencatat pemasukan Rp50.000 dengan judul "gaji"
- `keluar 50000 makan siang` → mencatat pengeluaran Rp50.000
- `saldo` → ringkasan pemasukan, pengeluaran, dan sisa dana bulan ini
- `bantuan` → daftar perintah

> Jangan pernah menulis token, nomor telepon asli, atau kata sandi di file
> ini atau di commit Git. Semua rahasia hanya disimpan sebagai Environment
> Variable di Vercel.

## 1. Buat Meta App dan produk WhatsApp

1. Buka [Meta App Dashboard](https://developers.facebook.com/apps) dan
   buat aplikasi baru (tipe "Other" / "Business" — pilih yang sesuai).
2. Di dalam aplikasi, tambahkan produk **WhatsApp**.
3. Meta otomatis membuat **nomor uji coba** (test phone number). Pakai nomor
   ini dulu untuk mencoba — gratis dan tidak butuh verifikasi bisnis.
4. Di pengaturan WhatsApp, tambahkan nomor WhatsApp pribadimu sebagai
   **nomor penerima uji** (test recipient), supaya nomor uji coba boleh
   membalas chat dari kamu.

## 2. Daftarkan webhook

Di halaman pengaturan WhatsApp (bagian Webhook / Configuration):

1. Klik **Edit** pada Callback URL, isi:
   - Callback URL: `https://jurnal-ku-orcin.vercel.app/whatsapp/webhook`
   - Verify Token: isi dengan token buatanmu sendiri, misalnya
     `<verify-token-dari-env-vars>-ACAK` (bebas, yang penting kamu ingat —
     nilai inilah yang nanti dimasukkan ke Vercel sebagai
     `WHATSAPP_VERIFY_TOKEN`).
2. Klik **Verify and save**. Meta akan memanggil URL di atas dengan
   `hub.mode=subscribe` — kalau verify token cocok, webhook terdaftar.
3. Centang (subscribe) field webhook **`messages`** supaya pesan masuk
   diteruskan ke JurnalKu.

## 3. Ambil token dan phone number ID

Masih di halaman pengaturan WhatsApp:

1. **Temporary access token**: ada di bagian atas halaman (berlaku 24 jam,
   cukup untuk uji coba). Untuk pemakaian jangka panjang, buat token
   permanen lewat **System User** di Meta Business Settings.
2. **Phone number ID**: tertera di halaman yang sama (angka panjang di bawah
   nama nomor uji coba).

## 4. Set environment variable di Vercel

Buka dashboard Vercel → proyek `jurnal-ku` → **Settings → Environment
Variables**, tambahkan keempat variabel ini (Production):

| Variable | Isi |
| --- | --- |
| `WHATSAPP_VERIFY_TOKEN` | Token yang kamu isi di langkah 2, contoh `<verify-token-dari-env-vars>-ACAK` |
| `WHATSAPP_APP_SECRET` | App Secret dari Meta App Dashboard → Settings → Basic |
| `WHATSAPP_TOKEN` | Token dari langkah 3 |
| `WHATSAPP_PHONE_NUMBER_ID` | Phone number ID dari langkah 3 |

Setelah menambah variabel, **redeploy** proyek supaya variabel baru berlaku.

## 5. Tambah kolom nomor WhatsApp di database

Buka **Neon SQL Editor**, jalankan:

```sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS whatsapp_number VARCHAR(255);
CREATE UNIQUE INDEX IF NOT EXISTS users_whatsapp_number_unique ON users (whatsapp_number);
```

(Kalau kamu menjalankan migration Laravel secara lokal, migration
`2026_12_03_000000_add_whatsapp_number_to_users_table.php` sudah tersedia
di repo dan melakukan hal yang sama.)

## 6. Hubungkan nomor WhatsApp ke akun JurnalKu

Di Neon SQL Editor, jalankan untuk akunmu (ganti placeholder-nya):

```sql
UPDATE users
SET whatsapp_number = '62xxxxxxxxxxx'
WHERE email = 'email-akun-jurnalku@contoh.com';
```

- Nomor ditulis dalam format internasional tanpa tanda `+`, contoh
  `6281234567890` (awalan `0` pada nomor Indonesia diganti `62`).
- Nomor ini adalah nomor WhatsApp **pengirim** — nomor HP kamu yang
  dipakai untuk mengirim chat ke nomor bisnis JurnalKu.

## 7. Cara menguji

Dari nomor WhatsApp yang sudah dihubungkan, kirim chat ke **nomor bisnis**
JurnalKu (nomor uji coba dari langkah 1):

1. `bantuan` → bot membalas daftar perintah.
2. `masuk 50000 tes` → bot membalas `Tercatat: Pemasukan Rp50.000 — tes`.
3. `keluar 25000 tes jajan` → bot membalas konfirmasi pengeluaran.
4. `saldo` → bot membalas ringkasan bulan ini.
5. Buka https://jurnal-ku-orcin.vercel.app/ dan periksa transaksi "tes"
   sudah muncul di daftar keuangan.

## 8. Catatan penting

- Pesan dari kamu ke nomor bisnis selalu gratis. Balasan bot gratis 1.000
  pesan per bulan per nomor; selebihnya dikenakan tarif Meta per pesan
  (per Oktober 2026, untuk Indonesia Rp356,65 per pesan layanan).
- Nomor uji coba hanya bisa membalas nomor yang terdaftar sebagai penerima
  uji. Untuk pemakaian penuh, daftarkan nomor bisnismu sendiri di Meta dan
  selesaikan verifikasi bisnis bila diminta.
- Token sementara hanya berlaku 24 jam. Kalau balasan berhenti, periksa
  dulu apakah `WHATSAPP_TOKEN` sudah kedaluwarsa — ganti dengan token baru
  atau token permanen (System User).
- Pesan yang tidak dikenali akan dibalas dengan contoh format yang benar.
  Pesan dari nomor yang belum terhubung ke akun JurnalKu akan dibalas
  dengan instruksi untuk menghubungkan nomornya dulu.
