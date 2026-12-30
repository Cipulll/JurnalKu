<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class WhatsAppController extends Controller
{
    /**
     * Verifikasi webhook Meta (GET). Meta mengirim hub.mode, hub.verify_token
     * dan hub.challenge; bila token cocok, kembalikan challenge sebagai teks.
     */
    public function verify(Request $request): Response
    {
        // PHP mengubah titik pada nama parameter query menjadi garis bawah,
        // jadi ?hub.mode=subscribe terbaca sebagai hub_mode. Terima keduanya.
        $mode = $request->query('hub_mode', $request->query('hub.mode'));
        $token = $request->query('hub_verify_token', $request->query('hub.verify_token'));
        $challenge = $request->query('hub_challenge', $request->query('hub.challenge'));
        $expected = (string) env('WHATSAPP_VERIFY_TOKEN', '');

        if ($mode === 'subscribe' && $expected !== '' && $token !== null
            && hash_equals($expected, (string) $token) && $challenge !== null
        ) {
            return response((string) $challenge, 200)
                ->header('Content-Type', 'text/plain');
        }

        return response('Forbidden', 403);
    }

    /**
     * Terima pesan masuk dari Meta (POST). Selalu jawab 200 secepatnya agar
     * Meta tidak me-retry; pencatatan dan balasan tidak boleh menggagalkan
     * response.
     */
    public function receive(Request $request): Response
    {
        $rawBody = $request->getContent();
        $secret = (string) env('WHATSAPP_APP_SECRET', '');

        if ($secret !== '') {
            $signature = $request->header('X-Hub-Signature-256', '');

            if ($signature === ''
                || ! hash_equals('sha256='.hash_hmac('sha256', $rawBody, $secret), $signature)
            ) {
                Log::warning('Webhook WhatsApp ditolak: signature tidak valid.');

                return response('Forbidden', 403);
            }
        } else {
            // Fail closed: tanpa secret, siapa pun bisa memalsukan pesan
            // dan mencatat transaksi atas nama nomor orang lain.
            Log::warning('Webhook WhatsApp ditolak: WHATSAPP_APP_SECRET belum disetel.');

            return response('Forbidden', 403);
        }

        $payload = json_decode($rawBody, true);

        if (! is_array($payload)) {
            return response()->json(['ok' => true]);
        }

        Log::info('Webhook WhatsApp diterima.', [
            'entries' => count($payload['entry'] ?? []),
        ]);

        foreach ($payload['entry'] ?? [] as $entry) {
            foreach ($entry['changes'] ?? [] as $change) {
                $value = $change['value'] ?? [];

                // Abaikan update status pengiriman dan sejenisnya.
                foreach ($value['messages'] ?? [] as $message) {
                    if (($message['type'] ?? null) !== 'text') {
                        continue;
                    }

                    $this->handleTextMessage(
                        (string) ($message['from'] ?? ''),
                        (string) ($message['text']['body'] ?? '')
                    );
                }
            }
        }

        return response()->json(['ok' => true]);
    }

    private function handleTextMessage(string $from, string $body): void
    {
        $from = $this->normalizeNumber($from);

        if ($from === '') {
            return;
        }

        $user = $this->findUserByNumber($from);

        if ($user === null) {
            $this->sendReply($from, 'Nomor WhatsApp ini belum terhubung ke akun JurnalKu. Hubungkan dulu dari pengaturan akun JurnalKu, lalu kirim pesan lagi.');

            return;
        }

        $text = trim(preg_replace('/\s+/', ' ', $body) ?? '');
        $lower = mb_strtolower($text);

        if ($lower === 'bantuan' || $lower === 'help' || $lower === 'menu') {
            $this->sendReply($from, $this->helpText());

            return;
        }

        if ($lower === 'saldo') {
            $this->sendReply($from, $this->balanceText($user));

            return;
        }

        if ($lower === 'masuk' || $lower === 'keluar'
            || str_starts_with($lower, 'masuk ') || str_starts_with($lower, 'keluar ')
        ) {
            $type = str_starts_with($lower, 'masuk') ? 'income' : 'expense';
            $rest = trim(mb_substr($text, $type === 'income' ? 5 : 6));
            $this->handleRecordTransaction($user, $from, $type, $rest);

            return;
        }

        $this->sendReply($from, "Perintah tidak dikenali.\n\nContoh yang benar:\nmasuk 50000 gaji\nkeluar 50000 makan siang\n\nKetik *bantuan* untuk daftar perintah.");
    }

    private function handleRecordTransaction(User $user, string $from, string $type, string $rest): void
    {
        $label = $type === 'income' ? 'Pemasukan' : 'Pengeluaran';

        if ($rest === '') {
            $this->sendReply($from, "Format: ".($type === 'income' ? 'masuk' : 'keluar')." <jumlah> <judul>\n\nContoh: ".($type === 'income' ? 'masuk' : 'keluar')." 50000 ".($type === 'income' ? 'gaji' : 'makan siang'));

            return;
        }

        $parts = explode(' ', $rest, 2);
        $amount = $this->parseAmount($parts[0]);

        if ($amount === null) {
            $this->sendReply($from, 'Jumlah tidak valid. Pakai angka saja, contoh: 50000, 50.000, 50rb, atau 1jt.');

            return;
        }

        $title = trim($parts[1] ?? '');

        if ($title === '') {
            $this->sendReply($from, 'Judul transaksi wajib diisi. Contoh: '.($type === 'income' ? 'masuk' : 'keluar').' '.$parts[0].' '.($type === 'income' ? 'gaji' : 'makan siang'));

            return;
        }

        $user->transactions()->create([
            'title' => mb_substr($title, 0, 160),
            'category' => 'Lainnya',
            'amount' => $amount,
            'type' => $type,
            'date' => now('Asia/Jakarta')->toDateString(),
        ]);

        $this->sendReply($from, 'Tercatat: '.$label.' '.$this->rupiah($amount).' — '.$title);
    }

    private function balanceText(User $user): string
    {
        $now = now('Asia/Jakarta');
        $start = $now->copy()->startOfMonth()->toDateString();
        $end = $now->copy()->endOfMonth()->toDateString();

        $income = (int) $user->transactions()
            ->where('type', 'income')
            ->whereBetween('date', [$start, $end])
            ->sum('amount');
        $expense = (int) $user->transactions()
            ->where('type', 'expense')
            ->whereBetween('date', [$start, $end])
            ->sum('amount');

        return 'Ringkasan bulan '.$this->indonesianMonth($now).":\n"
            .'Pemasukan bulan ini: '.$this->rupiah($income)."\n"
            .'Pengeluaran bulan ini: '.$this->rupiah($expense)."\n"
            .'Sisa dana: '.$this->rupiah($income - $expense);
    }

    private function indonesianMonth(\DateTimeInterface $date): string
    {
        $months = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
        ];

        return $months[(int) $date->format('n') - 1].' '.$date->format('Y');
    }

    private function helpText(): string
    {
        return "Perintah JurnalKu:\n\n"
            ."masuk <jumlah> <judul>\nCatat pemasukan. Contoh: masuk 50000 gaji\n\n"
            ."keluar <jumlah> <judul>\nCatat pengeluaran. Contoh: keluar 50000 makan siang\n\n"
            ."saldo\nLihat ringkasan keuangan bulan ini.\n\n"
            ."bantuan\nTampilkan daftar perintah ini.";
    }

    /**
     * Terima "50000", "50.000", "50,000", "50rb"/"50ribu" (x1000),
     * "1jt"/"1juta" (x1000000). Kembalikan null bila bukan angka positif
     * yang valid atau melebihi batas.
     */
    private function parseAmount(string $raw): ?int
    {
        $text = mb_strtolower(trim($raw));
        $multiplier = 1;

        foreach (['juta' => 1000000, 'jt' => 1000000, 'ribu' => 1000, 'rb' => 1000] as $suffix => $value) {
            if (str_ends_with($text, $suffix)) {
                $multiplier = $value;
                $text = trim(mb_substr($text, 0, -mb_strlen($suffix)));
                break;
            }
        }

        if ($text === '') {
            return null;
        }

        if (preg_match('/^\d{1,3}([.,]\d{3})+$/', $text)) {
            // Pemisah ribuan ala Indonesia: 50.000 atau 50,000.
            $number = (float) str_replace(['.', ','], '', $text);
        } elseif (preg_match('/^\d+([.,]\d+)?$/', $text)) {
            $number = (float) str_replace(',', '.', $text);
        } else {
            return null;
        }

        $amount = (int) round($number * $multiplier);

        if ($amount < 1 || $amount > 999999999999) {
            return null;
        }

        return $amount;
    }

    /**
     * Normalisasi nomor pengirim: hanya digit; awalan 0 diganti 62.
     */
    private function normalizeNumber(string $raw): string
    {
        $digits = preg_replace('/\D+/', '', $raw) ?? '';

        if (str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        }

        return $digits;
    }

    /**
     * Cari user berdasarkan nomor WhatsApp, cocokkan varian 62xxx dan 0xxx.
     */
    private function findUserByNumber(string $normalized): ?User
    {
        $candidates = [$normalized];

        if (str_starts_with($normalized, '62')) {
            $candidates[] = '0'.substr($normalized, 2);
        }

        return User::whereIn('whatsapp_number', $candidates)->first();
    }

    private function rupiah(int $amount): string
    {
        return 'Rp'.number_format($amount, 0, ',', '.');
    }

    /**
     * Kirim balasan lewat WhatsApp Cloud API. Bila token atau phone number
     * ID belum disetel, pencatatan tetap jalan — pengiriman hanya dilewati.
     * Kegagalan kirim tidak pernah menggagalkan response webhook.
     */
    private function sendReply(string $to, string $text): void
    {
        $token = (string) env('WHATSAPP_TOKEN', '');
        $phoneNumberId = (string) env('WHATSAPP_PHONE_NUMBER_ID', '');

        if ($token === '' || $phoneNumberId === '') {
            Log::warning('Balasan WhatsApp dilewati: WHATSAPP_TOKEN atau WHATSAPP_PHONE_NUMBER_ID belum disetel.');

            return;
        }

        try {
            $response = Http::withToken($token)
                ->timeout(10)
                ->post('https://graph.facebook.com/v21.0/'.$phoneNumberId.'/messages', [
                    'messaging_product' => 'whatsapp',
                    'to' => $to,
                    'type' => 'text',
                    'text' => [
                        'preview_url' => false,
                        'body' => $text,
                    ],
                ]);

            if (! $response->successful()) {
                Log::warning('Gagal mengirim balasan WhatsApp.', [
                    'status' => $response->status(),
                ]);
            }
        } catch (\Throwable $e) {
            Log::warning('Gagal mengirim balasan WhatsApp: '.$e->getMessage());
        }
    }
}
