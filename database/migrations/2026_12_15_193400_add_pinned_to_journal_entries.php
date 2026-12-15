<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('journal_entries', 'pinned')) {
            Schema::table('journal_entries', function (Blueprint $table) {
                $table->boolean('pinned')->default(false);
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('journal_entries', 'pinned')) {
            Schema::table('journal_entries', function (Blueprint $table) {
                $table->dropColumn('pinned');
            });
        }
    }
};
