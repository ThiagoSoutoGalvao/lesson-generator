<?php

namespace Tests\Feature;

use App\Models\PlacementResult;
use App\Models\User;
use App\Support\Placement;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** The public placement test and the Placement tab (2026-12-01). */
class PlacementTest extends TestCase
{
    use RefreshDatabase;

    /** Answers for one level: the first $right items right, the rest "I don't know". */
    private function answers(string $level, int $right): array
    {
        $L = collect(Placement::data()['levels'])->firstWhere('level', $level);
        return collect($L['items'])->map(fn ($it, $i) => $i < $right ? Placement::optionId($level, $i, $it['o'][0]) : null)->all();
    }

    public function test_questions_are_public_and_never_say_which_option_is_right(): void
    {
        $json = $this->getJson('/api/placement')->assertOk()->json();
        $this->assertCount(4, $json['levels']);
        $this->assertCount(16, $json['levels'][0]['items']);
        $item = $json['levels'][0]['items'][0];
        $this->assertSame(['kind', 'q', 'options'], array_keys($item));
        $this->assertSame(['id', 'text'], array_keys($item['options'][0]));
        $this->assertArrayHasKey('B2', $json['writing']);
    }

    public function test_check_says_only_whether_to_go_on(): void
    {
        $this->postJson('/api/placement/check', ['level' => 'A1', 'answers' => $this->answers('A1', 11)])->assertExactJson(['next' => true]);
        $this->postJson('/api/placement/check', ['level' => 'A1', 'answers' => $this->answers('A1', 10)])->assertExactJson(['next' => false]);
    }

    public function test_submit_scores_level_by_level_and_ignores_levels_after_a_fail(): void
    {
        $this->postJson('/api/placement', [
            'name' => ' Marina Lopes ', 'contact' => '(84) 99999-0000', 'job' => 'Financial assistant',
            'answers' => ['A1' => $this->answers('A1', 16), 'A2' => $this->answers('A2', 12), 'B1' => $this->answers('B1', 8), 'B2' => $this->answers('B2', 16)],
            'writing' => "Hi everyone,\nI'm Marina.", 'seconds' => 1200,
        ])->assertCreated();
        $r = PlacementResult::sole();
        $this->assertSame('Marina Lopes', $r->name);
        $this->assertSame('84999990000', $r->contact_key);
        $this->assertSame('A2', $r->highest_level);
        $this->assertSame(['A1', 'A2', 'B1'], array_keys($r->scores));
        $this->assertSame(['g' => 6, 'v' => 4, 's' => 3, 'r' => 3], $r->scores['A1']);
        $this->assertSame(12, array_sum($r->scores['A2']));
        $this->assertSame('A2', $r->writing_level);
        $this->assertSame('FirstSteps', Placement::suggested($r->highest_level));
    }

    public function test_a_beginner_keeps_no_writing_and_is_pointed_to_starter(): void
    {
        $this->postJson('/api/placement', ['name' => 'Júlia', 'contact' => 'julia@example.com', 'answers' => ['A1' => $this->answers('A1', 4)], 'writing' => 'x'])->assertCreated();
        $r = PlacementResult::sole();
        $this->assertNull($r->highest_level);
        $this->assertNull($r->writing);
        $this->assertSame('BusinessStarter', Placement::suggested(null));
    }

    public function test_one_test_per_contact_and_bots_are_ignored(): void
    {
        $body = ['name' => 'Caio', 'contact' => 'Caio@Example.com', 'answers' => ['A1' => $this->answers('A1', 16)]];
        $this->postJson('/api/placement', $body)->assertCreated();
        $this->postJson('/api/placement', ['contact' => 'caio@example.com '] + $body)->assertStatus(409);
        $this->postJson('/api/placement', ['contact' => 'bot@x.com', 'website' => 'spam'] + $body)->assertOk();
        $this->assertSame(1, PlacementResult::count());
    }

    public function test_only_the_shared_login_sees_and_edits_results(): void
    {
        $this->postJson('/api/placement', ['name' => 'Caio', 'contact' => '123', 'answers' => ['A1' => $this->answers('A1', 16)]])->assertCreated();
        $r = PlacementResult::sole();
        $shared = User::factory()->create(['email' => 'aurora@aurora.test']);
        $other  = User::factory()->create();

        $this->actingAs($other)->getJson('/api/placement-results')->assertForbidden();
        $this->actingAs($other)->patchJson("/api/placement-results/{$r->id}", ['status' => 'chat'])->assertForbidden();

        $this->actingAs($shared)->getJson('/api/placement-results')->assertOk()->assertJsonPath('results.0.suggested', 'BusinessStarter');
        $this->actingAs($shared)->patchJson("/api/placement-results/{$r->id}", ['status' => 'confirmed', 'course' => 'FirstSteps', 'chat_checks' => [true, true, false, true], 'notes' => 'Good.'])
            ->assertOk()->assertJsonPath('course', 'FirstSteps');
        $this->assertSame([true, true, false, true], $r->fresh()->chat_checks);
        // linking a student that belongs to another teacher is refused
        $stranger = User::factory()->create(['role' => 'student', 'teacher_id' => $other->id]);
        $this->actingAs($shared)->patchJson("/api/placement-results/{$r->id}", ['student_id' => $stranger->id])->assertStatus(422);
        $this->actingAs($shared)->deleteJson("/api/placement-results/{$r->id}")->assertOk();
        $this->assertSame(0, PlacementResult::count());
    }
}
