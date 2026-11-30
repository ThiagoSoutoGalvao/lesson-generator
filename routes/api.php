<?php

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\AudioUploadController;
use App\Http\Controllers\BackgroundController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\SavedActivityController;
use App\Http\Controllers\SectionController;
use App\Http\Controllers\StudentContentController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\TrilhaLessonBriefController;
use App\Http\Middleware\EnsureGenerationAllowed;
use App\Http\Middleware\EnsureStudent;
use App\Http\Middleware\EnsureTeacher;
use Illuminate\Support\Facades\Route;

// Placement test (2026-12-01): a public page, no login. Questions without answers, a per-level check, and the hand-in.
Route::get('/placement', [\App\Http\Controllers\PlacementController::class, 'questions'])->middleware('throttle:placement-read');
Route::post('/placement/check', [\App\Http\Controllers\PlacementController::class, 'check'])->middleware('throttle:placement-read');
Route::post('/placement', [\App\Http\Controllers\PlacementController::class, 'submit'])->middleware('throttle:placement-submit');

Route::middleware('auth:web')->group(function () {
    // Current user — the SPA branches on `role` at the top of App.jsx. Open to
    // both roles.
    Route::get('/me', fn () => auth()->user()->only(['id', 'name', 'role', 'trilha', 'is_active']));

    // Thematic background image for an activity — used by activity components on
    // both the teacher and student side, carries no user data.
    Route::get('/background', [BackgroundController::class, 'fetch']);

    // A listening activity's spoken lines (2026-11-26) — both roles, no user data.
    Route::get('/audio/{clip}', [\App\Http\Controllers\AudioController::class, 'show']);

    // Student content API — filtered by the student's trilha, not by owner.
    Route::middleware(EnsureStudent::class)->prefix('student')->group(function () {
        Route::get('/lessons', [StudentContentController::class, 'lessons']);
        Route::get('/activities/{activity}', [StudentContentController::class, 'activity']);
        Route::post('/attempts', [StudentContentController::class, 'storeAttempt']);
        Route::get('/progress', [StudentContentController::class, 'progress']);
        Route::get('/homework', [StudentContentController::class, 'homework']);
        Route::post('/writing', [\App\Http\Controllers\WritingSubmissionController::class, 'store']); // Cambridge Writing exam mode
    });

    // Everything else is teacher-only.
    Route::middleware(EnsureTeacher::class)->group(function () {
        Route::get('/students', [StudentController::class, 'index']);
        Route::post('/students', [StudentController::class, 'store']);
        Route::post('/students/taught', [StudentController::class, 'markTaught']);
        Route::patch('/students/{student}', [StudentController::class, 'update']);
        Route::delete('/students/{student}', [StudentController::class, 'destroy']);
        Route::get('/students/{student}/progress', [StudentController::class, 'progress']);
        Route::get('/students/{student}/writing', [\App\Http\Controllers\WritingSubmissionController::class, 'index']);
        Route::get('/placement-results', [\App\Http\Controllers\PlacementController::class, 'index']);   // Aurora shared login only
        Route::patch('/placement-results/{result}', [\App\Http\Controllers\PlacementController::class, 'update']);
        Route::delete('/placement-results/{result}', [\App\Http\Controllers\PlacementController::class, 'destroy']);
        Route::post('/students/{student}/speaking-checks', [StudentController::class, 'recordSpeaking']);
        Route::patch('/students/{student}/speaking-checks/{attempt}', [StudentController::class, 'updateSpeaking']);
        Route::get('/students/{student}/assignments', [StudentController::class, 'assignments']);
        Route::post('/students/{student}/assignments', [StudentController::class, 'assign']);
        Route::delete('/students/{student}/assignments/{assignment}', [StudentController::class, 'unassign']);

        Route::get('/documents', [DocumentController::class, 'index']);
        Route::post('/documents', [DocumentController::class, 'store']);

        // Every route that spends Claude API credit — GENERATION_ONLY_FOR can pause it per login.
        Route::middleware(EnsureGenerationAllowed::class)->group(function () {
            Route::post('/generate', [ActivityController::class, 'generate']);
            Route::post('/presentation/generate', [ActivityController::class, 'generatePresentation']);
            Route::post('/reading/generate', [ActivityController::class, 'generateReadingText']);
            Route::post('/essay-feedback/generate', [ActivityController::class, 'generateEssayFeedback']);
            Route::post('/lesson-draft', [\App\Http\Controllers\LessonDraftController::class, 'draft']);
            Route::post('/detect-sections', [SectionController::class, 'detect']);
            Route::post('/materials/{activity}/new-version', [\App\Http\Controllers\MaterialRedoController::class, 'preview']);
            Route::post('/materials/{activity}/replace', [\App\Http\Controllers\MaterialRedoController::class, 'approve']);
        });
        Route::get('/materials/{activity}/remake-status', [\App\Http\Controllers\MaterialRedoController::class, 'status']);

        Route::get('/activities', [SavedActivityController::class, 'index']);
        Route::post('/activities', [SavedActivityController::class, 'store']);
        Route::post('/activities/import', [SavedActivityController::class, 'import']);
        Route::patch('/activities/{activity}', [SavedActivityController::class, 'update']);
        Route::patch('/activities/{activity}/text', [\App\Http\Controllers\ActivityTextController::class, 'update']);
        Route::patch('/activities/{activity}/items', [\App\Http\Controllers\ActivityItemsController::class, 'update']); // edit / remove one item on screen
        Route::post('/activities/{activity}/copy', [SavedActivityController::class, 'copy']);
        Route::delete('/activities/{activity}', [SavedActivityController::class, 'destroy']);
        Route::get('/folders', [SavedActivityController::class, 'folders']);

        Route::get('/trilha-briefs', [TrilhaLessonBriefController::class, 'index']);
        Route::put('/trilha-briefs', [TrilhaLessonBriefController::class, 'upsert']);

        Route::post('/audio/upload', [AudioUploadController::class, 'store']);
        Route::get('/audio/status/{id}', [AudioUploadController::class, 'status']);
        Route::patch('/documents/{id}', [DocumentController::class, 'update']);
    });
});
