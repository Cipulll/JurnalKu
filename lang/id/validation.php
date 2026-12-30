<?php

/*
 * Pesan validasi Bahasa Indonesia untuk aturan yang dipakai JurnalKu.
 * Aturan lain yang tidak tercantum memakai fallback locale (en).
 */

return [
    'required' => ':attribute wajib diisi.',
    'string' => ':attribute harus berupa teks.',
    'integer' => ':attribute harus berupa angka bulat.',
    'boolean' => ':attribute harus bernilai benar atau salah.',
    'email' => ':attribute harus berupa alamat email yang valid.',
    'date' => ':attribute harus berupa tanggal yang valid.',
    'date_format' => ':attribute harus sesuai format :format.',
    'unique' => ':attribute sudah terdaftar. Coba masuk dengan email tersebut.',
    'confirmed' => 'Konfirmasi :attribute tidak cocok.',
    'in' => ':attribute yang dipilih tidak valid.',
    'min' => [
        'numeric' => ':attribute minimal :min.',
        'string' => ':attribute minimal :min karakter.',
    ],
    'max' => [
        'numeric' => ':attribute maksimal :max.',
        'string' => ':attribute maksimal :max karakter.',
    ],

    'attributes' => [
        'name' => 'Nama',
        'email' => 'Email',
        'password' => 'Kata sandi',
        'title' => 'Judul',
        'body' => 'Isi catatan',
        'category' => 'Kategori',
        'amount' => 'Jumlah',
        'type' => 'Jenis transaksi',
        'date' => 'Tanggal',
        'month' => 'Bulan',
        'recurrence' => 'Pengulangan',
        'noteType' => 'Tipe catatan',
        'pinned' => 'Sematkan',
        'done' => 'Status selesai',
        'target_amount' => 'Target tabungan',
        'saved_amount' => 'Dana tersimpan',
        'target_date' => 'Tanggal target',
    ],
];
