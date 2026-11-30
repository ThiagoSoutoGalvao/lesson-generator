<?php

namespace App\Http\Controllers;

use App\Models\PlacementResult;
use App\Models\User;
use App\Support\Placement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Aurora Business placement test (2026-12-01). Public: questions(), check(), submit(); no login, throttled, a hidden
 * "website" field catches bots, one test per WhatsApp / email in 30 days. Teacher: index / update / destroy, for the
 * Aurora shared login only (Placement::canSee). The person never sees a score: the page just says "we'll be in touch".
 */
class PlacementController extends Controller
{
    public function questions(): JsonResponse
    {
        return response()->json(Placement::publicTest());
    }

    /** At the end of a level: go on to the next level or not. Only yes / no, never the score. */
    public function check(Request $request): JsonResponse
    {
        $data = $request->validate([
            'level'     => 'required|in:' . implode(',', Placement::LEVELS),
            'answers'   => 'present|array|max:16',
            'answers.*' => 'nullable|string|max:20',
        ]);
        return response()->json(['next' => Placement::passed(Placement::score($data['level'], $data['answers']))]);
    }

    public function submit(Request $request): JsonResponse
    {
        if (filled($request->input('website'))) return response()->json(['ok' => true]); // a bot: say thanks, keep nothing

        $data = $request->validate([
            'name'      => 'required|string|max:120',
            'contact'   => 'required|string|max:120',
            'job'       => 'nullable|string|max:120',
            'answers'   => 'required|array',
            'answers.*' => 'array|max:16',
            'answers.*.*' => 'nullable|string|max:20',
            'writing'   => 'nullable|string|max:5000',
            'seconds'   => 'nullable|integer|min:0|max:86400',
        ]);
        $key = Placement::contactKey($data['contact']);
        if (PlacementResult::where('contact_key', $key)->where('created_at', '>', now()->subDays(30))->exists()) {
            return response()->json(['message' => 'We already have a test from this WhatsApp number or email. We’ll be in touch soon!'], 409);
        }

        $r = Placement::evaluate($data['answers']);
        $writing = $r['highest'] ? trim((string) ($data['writing'] ?? '')) : '';
        PlacementResult::create([
            'name'          => trim($data['name']),
            'contact'       => trim($data['contact']),
            'contact_key'   => $key,
            'job'           => filled($data['job'] ?? null) ? trim($data['job']) : null,
            'highest_level' => $r['highest'],
            'scores'        => $r['scores'],
            'answers'       => array_intersect_key($data['answers'], array_flip(Placement::LEVELS)),
            'writing'       => $writing !== '' ? $writing : null,
            'writing_level' => $writing !== '' ? $r['highest'] : null,
            'seconds_used'  => $data['seconds'] ?? null,
        ]);
        return response()->json(['ok' => true], 201);
    }

    public function index(Request $request): JsonResponse
    {
        abort_unless(Placement::canSee($request->user()), 403);
        $results = PlacementResult::latest()->limit(200)->get()->map(fn ($p) => $this->present($p));
        return response()->json(['results' => $results, 'pass' => Placement::pass(), 'courses' => Placement::COURSES]);
    }

    public function update(Request $request, PlacementResult $result): JsonResponse
    {
        abort_unless(Placement::canSee($request->user()), 403);
        $data = $request->validate([
            'status'        => 'sometimes|in:new,chat,confirmed',
            'course'        => 'sometimes|nullable|in:' . implode(',', array_keys(Placement::COURSES)),
            'chat_checks'   => 'sometimes|array|max:4',
            'chat_checks.*' => 'boolean',
            'notes'         => 'sometimes|nullable|string|max:5000',
            'student_id'    => 'sometimes|nullable|integer',
        ]);
        if (isset($data['student_id'])) {
            // only a student of the shared login that is looking at it
            abort_unless(User::where('id', $data['student_id'])->where('teacher_id', $request->user()->id)->exists(), 422);
        }
        $result->update($data);
        return response()->json($this->present($result->fresh()));
    }

    public function destroy(Request $request, PlacementResult $result): JsonResponse
    {
        abort_unless(Placement::canSee($request->user()), 403);
        $result->delete();
        return response()->json(['ok' => true]);
    }

    private function present(PlacementResult $p): array
    {
        return [
            'id' => $p->id, 'name' => $p->name, 'contact' => $p->contact, 'job' => $p->job,
            'highest_level' => $p->highest_level, 'scores' => $p->scores,
            'suggested' => Placement::suggested($p->highest_level),
            'writing' => $p->writing, 'writing_level' => $p->writing_level,
            'writing_task' => $p->writing_level ? (Placement::data()['writing'][$p->writing_level]['task'] ?? null) : null,
            'seconds_used' => $p->seconds_used, 'status' => $p->status, 'course' => $p->course,
            'chat_checks' => $p->chat_checks ?? [false, false, false, false], 'notes' => $p->notes,
            'student_id' => $p->student_id, 'created_at' => $p->created_at?->toIso8601String(),
        ];
    }
}
