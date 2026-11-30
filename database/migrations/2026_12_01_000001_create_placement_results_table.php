<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Aurora Business placement test (2026-12-01): one row per person who took the public test. Read on the
// Placement tab of the Aurora shared login; the teacher adds the video-chat checklist, notes and the course.
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('placement_results')) return;
        Schema::create('placement_results', function (Blueprint $t) {
            $t->id();
            $t->string('name', 120);
            $t->string('contact', 120);
            $t->string('contact_key', 120)->index();
            $t->string('job', 120)->nullable();
            $t->string('highest_level', 2)->nullable();   // null = stopped in A1
            $t->json('scores');                           // {"A1": {"g":6,"v":4,"s":3,"r":3}, ...}
            $t->json('answers');
            $t->text('writing')->nullable();
            $t->string('writing_level', 2)->nullable();
            $t->unsignedInteger('seconds_used')->nullable();
            $t->string('status', 20)->default('new');     // new · chat · confirmed
            $t->string('course', 40)->nullable();         // set when the teacher confirms
            $t->json('chat_checks')->nullable();
            $t->text('notes')->nullable();
            $t->unsignedBigInteger('student_id')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('placement_results');
    }
};
