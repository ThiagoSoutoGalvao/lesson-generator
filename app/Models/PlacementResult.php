<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** One person's placement test (2026-12-01). See App\Support\Placement. */
class PlacementResult extends Model
{
    protected $fillable = ['name', 'contact', 'contact_key', 'job', 'highest_level', 'scores', 'answers', 'writing',
        'writing_level', 'seconds_used', 'status', 'course', 'chat_checks', 'notes', 'student_id'];

    protected function casts(): array
    {
        return ['scores' => 'array', 'answers' => 'array', 'chat_checks' => 'array'];
    }
}
