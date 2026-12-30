<?php


use App\Http\Controllers\AuthController;
use App\Http\Controllers\JournalController;
use App\Http\Controllers\WhatsAppController;
use Illuminate\Support\Facades\Route;

Route::view('/', 'app')->name('login');

// Webhook WhatsApp (Meta) — publik, di luar group auth.
Route::get('/whatsapp/webhook', [WhatsAppController::class, 'verify']);
Route::post('/whatsapp/webhook', [WhatsAppController::class, 'receive']);

Route::middleware('guest')->group(function (): void {
    Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
});

Route::post('/auth/logout', [AuthController::class, 'logout'])->middleware('auth');

Route::prefix('app-api')->middleware('auth')->group(function (): void {
    Route::get('/bootstrap', [JournalController::class, 'bootstrap'])->name('bootstrap');
    Route::post('/change-password', [AuthController::class, 'changePassword'])->middleware('throttle:5,1');
    Route::post('/tasks', [JournalController::class, 'storeTask']);
    Route::patch('/tasks/{taskId}', [JournalController::class, 'updateTask'])->whereNumber('taskId');
    Route::delete('/tasks/{taskId}', [JournalController::class, 'deleteTask'])->whereNumber('taskId');
    Route::post('/transactions', [JournalController::class, 'storeTransaction']);
    Route::patch('/transactions/{transactionId}', [JournalController::class, 'updateTransaction'])->whereNumber('transactionId');
    Route::delete('/transactions/{transactionId}', [JournalController::class, 'deleteTransaction'])->whereNumber('transactionId');
    Route::post('/notes', [JournalController::class, 'storeNote']);
    Route::patch('/notes/{noteId}', [JournalController::class, 'updateNote'])->whereNumber('noteId');
    Route::delete('/notes/{noteId}', [JournalController::class, 'deleteNote'])->whereNumber('noteId');
    Route::post('/budgets', [JournalController::class, 'storeBudget']);
    Route::delete('/budgets/{budgetId}', [JournalController::class, 'deleteBudget'])->whereNumber('budgetId');
    Route::post('/goals', [JournalController::class, 'storeGoal']);
    Route::patch('/goals/{goalId}', [JournalController::class, 'updateGoal'])->whereNumber('goalId');
    Route::delete('/goals/{goalId}', [JournalController::class, 'deleteGoal'])->whereNumber('goalId');
});
