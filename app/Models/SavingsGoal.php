<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SavingsGoal extends Model
{
    protected $fillable = [
        'title',
        'target_amount',
        'saved_amount',
        'target_date',
    ];

    protected function casts(): array
    {
        return [
            'target_amount' => 'integer',
            'saved_amount' => 'integer',
            'target_date' => 'date',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
