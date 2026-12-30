<?php

namespace App\Http\Controllers;

use App\Models\Budget;
use App\Models\JournalEntry;
use App\Models\SavingsGoal;
use App\Models\Task;
use App\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;

class JournalController extends Controller
{
    public function bootstrap(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ],
            'tasks' => $user->tasks()->orderBy('due_date')->orderByDesc('created_at')->get()
                ->map(fn (Task $task) => $this->taskPayload($task)),
            'transactions' => $user->transactions()->orderByDesc('date')->orderByDesc('id')->get()
                ->map(fn (Transaction $transaction) => $this->transactionPayload($transaction)),
            'notes' => $user->journalEntries()
                // Catatan yang disematkan selalu di atas; kolom pinned
                // mungkin belum ada di database produksi.
                ->when(Schema::hasColumn('journal_entries', 'pinned'), fn ($query) => $query->orderByDesc('pinned'))
                ->orderByDesc('date')->orderByDesc('id')->get()
                ->map(fn (JournalEntry $entry) => $this->notePayload($entry)),
            'budgets' => $user->budgets()->orderBy('category')->get()
                ->map(fn (Budget $budget) => $this->budgetPayload($budget)),
            'goals' => $user->goals()->orderByDesc('created_at')->get()
                ->map(fn (SavingsGoal $goal) => $this->goalPayload($goal)),
        ]);
    }

    public function storeTask(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'date' => ['nullable', 'date'],
            'recurrence' => ['nullable', Rule::in(['none', 'daily', 'weekly', 'monthly'])],
        ]);
        $task = $request->user()->tasks()->create([
            'title' => $data['title'],
            'due_date' => $data['date'] ?? null,
            'is_completed' => false,
            'recurrence' => $data['recurrence'] ?? 'none',
        ]);

        return response()->json($this->taskPayload($task), 201);
    }

    public function updateTask(Request $request, int $taskId): JsonResponse
    {
        $task = $request->user()->tasks()->findOrFail($taskId);
        $wasDone = $task->is_completed;
        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:160'],
            'date' => ['sometimes', 'nullable', 'date'],
            'done' => ['sometimes', 'boolean'],
            'recurrence' => ['sometimes', Rule::in(['none', 'daily', 'weekly', 'monthly'])],
        ]);

        $task->fill([
            ...array_key_exists('title', $data) ? ['title' => $data['title']] : [],
            ...array_key_exists('date', $data) ? ['due_date' => $data['date']] : [],
            ...array_key_exists('done', $data) ? ['is_completed' => $data['done']] : [],
            ...array_key_exists('recurrence', $data) ? ['recurrence' => $data['recurrence']] : [],
        ])->save();

        $task->refresh();
        $payload = $this->taskPayload($task);

        if (! $wasDone && $task->is_completed && $task->recurrence !== 'none') {
            $today = now('Asia/Jakarta')->startOfDay();
            $base = $task->due_date ? $task->due_date->copy()->startOfDay() : $today->copy();
            // Tugas berulang yang telat diselesaikan: kemunculan berikutnya
            // dihitung dari hari ini, bukan langsung ikut terlambat.
            if ($base->lt($today)) {
                $base = $today->copy();
            }
            $nextDate = match ($task->recurrence) {
                'daily' => $base->addDay(),
                'weekly' => $base->addWeek(),
                // addMonthNoOverflow: 31 Jan -> 28 Feb, bukan lompat ke Maret.
                'monthly' => $base->addMonthNoOverflow(),
                default => null,
            };
            if ($nextDate) {
                $nextTask = $request->user()->tasks()->create([
                    'title' => $task->title,
                    'due_date' => $nextDate->format('Y-m-d'),
                    'is_completed' => false,
                    'recurrence' => $task->recurrence,
                ]);
                $payload['nextTask'] = $this->taskPayload($nextTask);
            }
        }

        return response()->json($payload);
    }

    public function deleteTask(Request $request, int $taskId): JsonResponse
    {
        $request->user()->tasks()->findOrFail($taskId)->delete();

        return response()->json([], 204);
    }

    public function storeTransaction(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'category' => ['required', Rule::in(['Gaji', 'Freelance', 'Investasi', 'Makanan', 'Belanja', 'Transportasi', 'Tagihan', 'Lainnya'])],
            'amount' => ['required', 'integer', 'min:1', 'max:999999999999'],
            'type' => ['required', Rule::in(['income', 'expense'])],
            'date' => ['required', 'date'],
        ]);
        $transaction = $request->user()->transactions()->create($data);

        return response()->json($this->transactionPayload($transaction), 201);
    }

    public function updateTransaction(Request $request, int $transactionId): JsonResponse
    {
        $transaction = $request->user()->transactions()->findOrFail($transactionId);
        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:160'],
            'category' => ['sometimes', 'required', Rule::in(['Gaji', 'Freelance', 'Investasi', 'Makanan', 'Belanja', 'Transportasi', 'Tagihan', 'Lainnya'])],
            'amount' => ['sometimes', 'required', 'integer', 'min:1', 'max:999999999999'],
            'type' => ['sometimes', 'required', Rule::in(['income', 'expense'])],
            'date' => ['sometimes', 'required', 'date'],
        ]);

        $transaction->fill([
            ...array_key_exists('title', $data) ? ['title' => $data['title']] : [],
            ...array_key_exists('category', $data) ? ['category' => $data['category']] : [],
            ...array_key_exists('amount', $data) ? ['amount' => $data['amount']] : [],
            ...array_key_exists('type', $data) ? ['type' => $data['type']] : [],
            ...array_key_exists('date', $data) ? ['date' => $data['date']] : [],
        ])->save();

        return response()->json($this->transactionPayload($transaction->refresh()));
    }

    public function deleteTransaction(Request $request, int $transactionId): JsonResponse
    {
        $request->user()->transactions()->findOrFail($transactionId)->delete();

        return response()->json([], 204);
    }

    public function storeNote(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'body' => ['required', 'string', 'max:10000'],
            'date' => ['required', 'date'],
            'noteType' => ['nullable', Rule::in(['text', 'points'])],
            'pinned' => ['nullable', 'boolean'],
        ]);
        $entry = $request->user()->journalEntries()->create([
            'title' => $data['title'],
            'body' => $data['body'],
            'date' => $data['date'],
            // Kolom note_type mungkin belum ada di database produksi;
            // hanya tulis kalau kolomnya sudah tersedia.
            ...Schema::hasColumn('journal_entries', 'note_type')
                ? ['note_type' => $data['noteType'] ?? 'text']
                : [],
            ...Schema::hasColumn('journal_entries', 'pinned')
                ? ['pinned' => $data['pinned'] ?? false]
                : [],
        ]);

        return response()->json($this->notePayload($entry), 201);
    }

    public function updateNote(Request $request, int $noteId): JsonResponse
    {
        $entry = $request->user()->journalEntries()->findOrFail($noteId);
        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:160'],
            'body' => ['sometimes', 'required', 'string', 'max:10000'],
            'date' => ['sometimes', 'required', 'date'],
            'noteType' => ['sometimes', 'nullable', Rule::in(['text', 'points'])],
            'pinned' => ['sometimes', 'boolean'],
        ]);

        $entry->fill([
            ...array_key_exists('title', $data) ? ['title' => $data['title']] : [],
            ...array_key_exists('body', $data) ? ['body' => $data['body']] : [],
            ...array_key_exists('date', $data) ? ['date' => $data['date']] : [],
            ...array_key_exists('noteType', $data) && $data['noteType'] !== null && Schema::hasColumn('journal_entries', 'note_type')
                ? ['note_type' => $data['noteType']]
                : [],
            ...array_key_exists('pinned', $data) && Schema::hasColumn('journal_entries', 'pinned')
                ? ['pinned' => $data['pinned']]
                : [],
        ])->save();

        return response()->json($this->notePayload($entry->refresh()));
    }

    public function deleteNote(Request $request, int $noteId): JsonResponse
    {
        $entry = $request->user()->journalEntries()->findOrFail($noteId);

        // Catatan yang disematkan terlindungi: lepas sematannya dulu
        // sebelum bisa dihapus, supaya tidak terhapus tidak sengaja.
        if (Schema::hasColumn('journal_entries', 'pinned') && $entry->pinned) {
            return response()->json([
                'message' => 'Catatan ini sedang disematkan dan tidak bisa dihapus. Lepas sematannya dulu kalau memang ingin menghapus.',
            ], 422);
        }

        $entry->delete();

        return response()->json([], 204);
    }

    public function storeBudget(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category' => ['required', Rule::in(['Makanan', 'Belanja', 'Transportasi', 'Tagihan', 'Lainnya'])],
            'month' => ['required', 'date_format:Y-m'],
            'amount' => ['required', 'integer', 'min:1', 'max:999999999999'],
        ]);
        $budget = $request->user()->budgets()->updateOrCreate(
            ['category' => $data['category'], 'month' => $data['month']],
            ['amount' => $data['amount']]
        );

        return response()->json($this->budgetPayload($budget->refresh()), $budget->wasRecentlyCreated ? 201 : 200);
    }

    public function deleteBudget(Request $request, int $budgetId): JsonResponse
    {
        $request->user()->budgets()->findOrFail($budgetId)->delete();

        return response()->json([], 204);
    }

    public function storeGoal(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'target_amount' => ['required', 'integer', 'min:1', 'max:999999999999'],
            'target_date' => ['nullable', 'date'],
        ]);
        $goal = $request->user()->goals()->create([
            'title' => $data['title'],
            'target_amount' => $data['target_amount'],
            'saved_amount' => 0,
            'target_date' => $data['target_date'] ?? null,
        ]);

        return response()->json($this->goalPayload($goal), 201);
    }

    public function updateGoal(Request $request, int $goalId): JsonResponse
    {
        $goal = $request->user()->goals()->findOrFail($goalId);
        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:160'],
            'target_amount' => ['sometimes', 'required', 'integer', 'min:1', 'max:999999999999'],
            'saved_amount' => ['sometimes', 'required', 'integer', 'min:0', 'max:999999999999'],
            'target_date' => ['sometimes', 'nullable', 'date'],
        ]);

        $goal->fill([
            ...array_key_exists('title', $data) ? ['title' => $data['title']] : [],
            ...array_key_exists('target_amount', $data) ? ['target_amount' => $data['target_amount']] : [],
            ...array_key_exists('saved_amount', $data) ? ['saved_amount' => $data['saved_amount']] : [],
            ...array_key_exists('target_date', $data) ? ['target_date' => $data['target_date']] : [],
        ])->save();

        return response()->json($this->goalPayload($goal->refresh()));
    }

    public function deleteGoal(Request $request, int $goalId): JsonResponse
    {
        $request->user()->goals()->findOrFail($goalId)->delete();

        return response()->json([], 204);
    }

    private function taskPayload(Task $task): array
    {
        return [
            'id' => $task->id,
            'title' => $task->title,
            'dueDate' => $task->due_date?->format('Y-m-d'),
            'done' => $task->is_completed,
            'recurrence' => $task->recurrence ?? 'none',
        ];
    }

    private function transactionPayload(Transaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'title' => $transaction->title,
            'category' => $transaction->category,
            'amount' => $transaction->amount,
            'type' => $transaction->type,
            'date' => $transaction->date->format('Y-m-d'),
        ];
    }

    private function notePayload(JournalEntry $entry): array
    {
        return [
            'id' => $entry->id,
            'title' => $entry->title,
            'body' => $entry->body,
            'date' => $entry->date->format('Y-m-d'),
            'noteType' => $entry->note_type ?? 'text',
            'pinned' => (bool) ($entry->pinned ?? false),
        ];
    }

    private function budgetPayload(Budget $budget): array
    {
        return [
            'id' => $budget->id,
            'category' => $budget->category,
            'month' => $budget->month,
            'amount' => $budget->amount,
        ];
    }

    private function goalPayload(SavingsGoal $goal): array
    {
        return [
            'id' => $goal->id,
            'title' => $goal->title,
            'targetAmount' => $goal->target_amount,
            'savedAmount' => $goal->saved_amount,
            'targetDate' => $goal->target_date?->format('Y-m-d'),
        ];
    }
}
