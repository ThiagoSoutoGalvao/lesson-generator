<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// 2026-12-03: the personal course LayraneB1 becomes SpeakoutB1 (Thiago uses the book with other students too).
// Safe to re-run: it only touches rows that still carry the old name.
return new class extends Migration
{
    public function up(): void
    {
        foreach (['activities' => 'trilha', 'users' => 'trilha', 'trilha_lesson_briefs' => 'trilha', 'placement_results' => 'course'] as $table => $col) {
            if (Schema::hasTable($table) && Schema::hasColumn($table, $col)) {
                DB::table($table)->where($col, 'LayraneB1')->update([$col => 'SpeakoutB1']);
            }
        }
        DB::table('activities')->where('trilha', 'SpeakoutB1')->where('name', 'like', 'LAYRANE B1 %')->orderBy('id')
            ->each(fn ($a) => DB::table('activities')->where('id', $a->id)
                ->update(['name' => 'SPEAKOUT B1 ' . substr($a->name, strlen('LAYRANE B1 '))]));
    }

    public function down(): void
    {
        // Not reversed on purpose: the old name is gone from the code.
    }
};
